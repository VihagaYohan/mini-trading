import { cmsNavigationResponseSchema, ROUTE_PATHS, type PageContent } from '@mini/contracts';
import { describe, expect, it } from 'vitest';
import { buildNavigationCatalogue } from '../src/adapters/in/http/cms-navigation';
import type { CmsPageDraft } from '../src/application/ports/pages';

function record(draft: PageContent, publishedVersion: number | null = null): CmsPageDraft {
  return { draft, publishedVersion };
}

describe('CMS navigation catalogue', () => {
  it('reports the registry and real draft references, including custom links and bound stock events', () => {
    const home = record({
      schemaVersion: 1,
      slug: 'home',
      kind: 'home',
      title: { en: 'Home', ar: 'الرئيسية' },
      sections: [
        {
          id: 'learn',
          version: 1,
          widget: 'heroBanner',
          props: { title: { en: 'Learn', ar: 'تعلم' }, ctaLabel: { en: 'Open', ar: 'فتح' } },
          data: null,
          actions: {
            onCtaPress: { type: 'navigate', route: { name: 'page', params: { slug: 'basics' } } },
          },
        },
        {
          id: 'movers',
          version: 1,
          widget: 'marketMovers',
          props: { title: { en: 'Top movers', ar: 'الأكثر تحركا' } },
          data: { source: 'topMovers', params: { limit: 5, direction: 'gainers' } },
          actions: {
            onItemPress: { type: 'openStock', symbol: '$item.symbol' },
            onPricePress: {
              type: 'navigate',
              route: { name: 'stock', params: { symbol: '$item.symbol' } },
            },
          },
        },
      ],
    });
    const custom = record({
      schemaVersion: 1,
      slug: 'basics',
      kind: 'custom',
      title: { en: 'Basics', ar: 'الأساسيات' },
      sections: [],
    });
    const routes = cmsNavigationResponseSchema.parse(buildNavigationCatalogue([home, custom]));
    expect(routes.filter((route) => route.source === 'system').map((route) => route.path)).toEqual(
      Object.values(ROUTE_PATHS),
    );
    expect(routes.find((route) => route.name === 'stock')).toMatchObject({
      parameters: ['symbol'],
      whereUsed: ['Stock lists', 'Home · Top movers'],
    });
    expect(routes.find((route) => route.name === 'page')).toMatchObject({
      parameters: ['slug'],
      whereUsed: ['Home · Learn'],
    });
    expect(routes.find((route) => route.name === 'basics')).toMatchObject({
      path: '/page/basics',
      status: 'draft',
      description: 'Basics',
      minimumVersion: '1.1.0',
      whereUsed: ['Home · Learn'],
    });
  });

  it('keeps registry routes discoverable without any CMS pages', () => {
    const routes = buildNavigationCatalogue([]);
    expect(routes).toHaveLength(Object.keys(ROUTE_PATHS).length);
    expect(routes.find((route) => route.name === 'alerts')?.whereUsed).toEqual([]);
  });

  it('distinguishes sections with the same title and deduplicates repeated events within a section', () => {
    const section = {
      id: 'one',
      version: 1 as const,
      widget: 'promoCard' as const,
      props: {
        title: { en: 'Explore', ar: 'استكشف' },
        ctaLabel: { en: 'Open', ar: 'فتح' },
        tone: 'brand' as const,
      },
      data: null,
      actions: {
        onPress: { type: 'navigate' as const, route: { name: 'markets' as const } },
        onCtaPress: { type: 'navigate' as const, route: { name: 'markets' as const } },
      },
    };
    const home = record({
      schemaVersion: 1,
      slug: 'home',
      kind: 'home',
      title: { en: 'Home', ar: 'الرئيسية' },
      sections: [section, { ...section, id: 'two' }],
    });
    const routes = buildNavigationCatalogue([home]);
    expect(routes.find((route) => route.name === 'markets')?.whereUsed).toEqual([
      'Main navigation',
      'Home · Explore (home/one)',
      'Home · Explore (home/two)',
    ]);
  });
});
