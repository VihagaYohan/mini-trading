import type { PageContent, Section } from '@mini/contracts';
import { createMemoryFlags } from '../src/flags';
import { executePageAction, PageRenderer, resolveDataSource, resolvePageAction } from '../src/page';
import { describe, expect, it, vi } from 'vitest';

const home: PageContent = {
  schemaVersion: 1,
  slug: 'home',
  kind: 'home',
  title: { en: 'Home', ar: 'الرئيسية' },
  sections: [
    {
      id: 'hero',
      widget: 'heroBanner',
      version: 1,
      props: { title: { en: 'Invest', ar: 'استثمر' }, ctaLabel: { en: 'Markets', ar: 'الأسواق' } },
      data: null,
      actions: { onCtaPress: { type: 'navigate', route: { name: 'markets' } } },
      visibility: { audience: 'guests', locales: ['en'], flag: 'cms-home' },
    },
    {
      id: 'movers',
      widget: 'stockCarousel',
      version: 1,
      props: {},
      data: { source: 'topMovers', params: { limit: 5 } },
      actions: {
        onItemPress: { type: 'openStock', symbol: '$item.symbol' },
      },
    },
  ],
};

const stockDetail: PageContent = {
  ...home,
  slug: 'stock-detail',
  kind: 'stockDetail',
  sections: [
    {
      id: 'header',
      widget: 'stockHeader',
      version: 1,
      props: {},
      data: { source: 'stockQuote', params: { symbol: '$route.symbol' } },
      actions: {},
    },
  ],
};

const published = (content: PageContent) => ({ ...content, version: 1, publishedAt: 1 });

describe('PageRenderer', () => {
  it('renders visible registered widgets and passes resolved data parameters', () => {
    const flags = createMemoryFlags({ 'cms-home': true });
    const renderer = new PageRenderer<Record<string, unknown>>({
      heroBanner: ({ section, dataSource }) => ({ widget: section.widget, dataSource }),
      stockCarousel: ({ section, dataSource }) => ({ widget: section.widget, dataSource }),
    });

    const result = renderer.render(published(home), { locale: 'en', audience: 'guests', flags });

    expect(result).toMatchObject({
      status: 'ok',
      sections: [{ widget: 'heroBanner' }, { widget: 'stockCarousel' }],
    });
    if (result.status !== 'ok') throw new Error('Expected a renderable page');
    expect(result.sections[1]?.view).toEqual({
      widget: 'stockCarousel',
      dataSource: { source: 'topMovers', params: { limit: 5 } },
    });
  });

  it('skips sections by visibility, unsupported registry entries, and missing route bindings', () => {
    const renderer = new PageRenderer({ heroBanner: () => 'hero' });
    const hidden = renderer.render(published(home), {
      locale: 'ar',
      audience: 'signedIn',
      flags: createMemoryFlags(),
    });
    expect(hidden).toMatchObject({
      status: 'ok',
      sections: [],
      skippedSections: [
        { id: 'hero', reason: 'notVisible' },
        { id: 'movers', reason: 'unregisteredWidget' },
      ],
    });

    const routeRenderer = new PageRenderer({ stockHeader: () => 'header' });
    const unresolved = routeRenderer.render(published(stockDetail), {
      locale: 'en',
      audience: 'guests',
    });
    expect(unresolved).toMatchObject({
      status: 'ok',
      sections: [],
      skippedSections: [{ id: 'header', reason: 'unresolvedDataSource' }],
    });
  });

  it('keeps bad input safe and isolates a widget render failure', () => {
    const onWidgetError = vi.fn();
    const renderer = new PageRenderer({
      heroBanner: () => {
        throw new Error('broken widget');
      },
    });
    expect(renderer.render({ schemaVersion: 2 }, { locale: 'en', audience: 'guests' })).toEqual({
      status: 'tooNew',
    });
    const result = renderer.render(
      published(home),
      {
        locale: 'en',
        audience: 'guests',
        flags: createMemoryFlags({ 'cms-home': true }),
      },
      { onWidgetError },
    );
    expect(result).toMatchObject({
      status: 'ok',
      sections: [],
      skippedSections: [{ reason: 'renderError' }, { reason: 'unregisteredWidget' }],
    });
    expect(onWidgetError).toHaveBeenCalledOnce();
  });
});

describe('CMS action handling', () => {
  it('resolves item bindings only when an item symbol is available', () => {
    expect(resolvePageAction({ type: 'openStock', symbol: '$item.symbol' })).toBeNull();
    expect(resolvePageAction({ type: 'openStock', symbol: '$item.symbol' }, 'AAPL')).toEqual({
      type: 'openStock',
      symbol: 'AAPL',
    });
    expect(
      resolvePageAction(
        {
          type: 'navigate',
          route: { name: 'stock', params: { symbol: '$item.symbol' } },
        },
        'MSFT',
      ),
    ).toEqual({ type: 'navigate', route: { name: 'stock', params: { symbol: 'MSFT' } } });
  });

  it('emits and executes typed actions without knowing the platform navigator', () => {
    const actions: string[] = [];
    const handlers = {
      navigate: () => actions.push('navigate'),
      openStock: (symbol: string) => actions.push(`stock:${symbol}`),
      toggleWatchlist: (symbol: string) => actions.push(`watchlist:${symbol}`),
      openUrl: (url: string) => actions.push(`url:${url}`),
    };
    executePageAction({ type: 'navigate', route: { name: 'home' } }, handlers);
    executePageAction({ type: 'openStock', symbol: 'AAPL' }, handlers);
    executePageAction({ type: 'toggleWatchlist', symbol: 'MSFT' }, handlers);
    executePageAction({ type: 'openUrl', url: 'https://example.com' }, handlers);
    expect(actions).toEqual([
      'navigate',
      'stock:AAPL',
      'watchlist:MSFT',
      'url:https://example.com',
    ]);
  });

  it('passes a resolved action to a widget only after the widget triggers the event', () => {
    const onAction = vi.fn();
    const renderer = new PageRenderer({
      stockCarousel: ({ trigger }) => {
        expect(trigger('onItemPress', 'AAPL')).toBe(true);
        return 'carousel';
      },
    });
    renderer.render(
      published({ ...home, sections: [home.sections[1] as Section] }),
      {
        locale: 'en',
        audience: 'guests',
      },
      { onAction },
    );
    expect(onAction).toHaveBeenCalledWith({
      sectionId: 'movers',
      event: 'onItemPress',
      action: { type: 'openStock', symbol: 'AAPL' },
    });
  });
});

describe('resolveDataSource', () => {
  it('binds route symbols only on the stock route', () => {
    const source = { source: 'stockQuote', params: { symbol: '$route.symbol' } } as const;
    expect(resolveDataSource(source)).toBeNull();
    expect(resolveDataSource(source, { name: 'home' })).toBeNull();
    expect(resolveDataSource(source, { name: 'stock', params: { symbol: 'AAPL' } })).toEqual({
      source: 'stockQuote',
      params: { symbol: 'AAPL' },
    });
  });
});
