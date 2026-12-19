import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  type PageContent,
  type Route,
  type Section,
  type WidgetRegistry,
  buildPath,
  dataSourceSchema,
  linksOf,
  matchPath,
  pageSchema,
  pageSummarySchema,
  pageVersionSchema,
  pageContentSchema,
  pageReleaseIssues,
  parsePage,
  richTextSchema,
  sectionSchema,
  widgetSchemas,
} from '../src/index';
import { carousel, detailPage, hero, homePage, published, stockHeader } from './fixtures';

const throughJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value));
const pageWith = (...sections: unknown[]) => ({ ...homePage, sections });
const problemsOf = (page: unknown) =>
  (pageContentSchema.safeParse(page).error?.issues ?? []).map(({ path, message }) => ({
    path: path.join('.'),
    message,
  }));

describe('routes', () => {
  const routes: [Route, string][] = [
    [{ name: 'home' }, '/'],
    [{ name: 'markets' }, '/markets'],
    [{ name: 'stock', params: { symbol: 'BRK.B' } }, '/markets/BRK.B'],
    [{ name: 'watchlist' }, '/watchlist'],
    [{ name: 'settings' }, '/settings'],
    [{ name: 'page', params: { slug: 'investing-basics' } }, '/page/investing-basics'],
    [{ name: 'alerts' }, '/alerts'],
  ];

  it.each(routes)('%j ⇄ %s', (route, path) => {
    expect(buildPath(route)).toBe(path);
    expect(matchPath(path)).toEqual(route);
  });

  it('ignores the query, the hash and a trailing slash', () => {
    const route = { name: 'stock', params: { symbol: 'AAPL' } };
    expect(matchPath('/markets/AAPL/?range=1W#chart')).toEqual(route);
  });

  it.each(['/nope', '/markets/AAPL/news', '/markets/not a symbol', '/page/Bad_Slug'])(
    'returns null for %s',
    (path) => {
      expect(matchPath(path)).toBeNull();
    },
  );
});

describe('rich text', () => {
  it.each([
    'Plain text, a < b && c > d',
    '**Bold** and [a link](https://example.com/a?b=c#d).\n\nNext paragraph [sic].',
    'اقرأ [المزيد](https://example.com)',
  ])('accepts %j', (markdown) => {
    expect(richTextSchema.safeParse(markdown).error).toBeUndefined();
  });

  it.each([
    ['a script link', '[x](javascript:alert(1))'],
    ['a script link without brackets', '[x](javascript:void)'],
    ['a disguised script link', '[x](javascript&#58;void)'],
    ['an http link', '[x](http://example.com)'],
    ['a relative link', '[x](/markets)'],
    ['a link with a nested label', '[a [b]](javascript:void)'],
    ['a link with a title', '[x](https://example.com "title")'],
    ['a reference link', '[x][1]\n\n[1]: javascript:void'],
    ['an autolink', '<javascript:void>'],
    ['HTML', 'Hi <img src=x onerror=alert(1)>'],
    ['HTML inside a label', '[<img src=x onerror=alert(1)>](https://example.com)'],
    ['an autolink inside a label', '[<javascript:void>](https://example.com)'],
    ['a host hidden by an escape', '[x](https://good.com\\@evil.com)'],
    ['a host hidden by an entity', '[x](https://evil.com&sol;@good.com)'],
    ['an entity in the path', '[x](https://good.com/&#x2e;)'],
    ['a definition inside a target', '[foo](https://good.com/]:https://evil.com/)'],
    ['a backslash escape', '[foo\\](https://good.com/x)'],
    ['an image', '![x](https://example.com/x.png)'],
    ['nothing', '  '],
  ])('rejects %s', (_case, markdown) => {
    expect(richTextSchema.safeParse(markdown).success).toBe(false);
  });

  it('lists links for the domain allowlist', () => {
    expect(linksOf('[a](https://a.com) and [b](https://b.com/x)')).toEqual([
      'https://a.com',
      'https://b.com/x',
    ]);
  });
});

describe('publishing a page (strict)', () => {
  it('accepts pages that together use every widget, unchanged after JSON', () => {
    for (const page of [homePage, detailPage]) {
      expect(pageContentSchema.parse(throughJson(page))).toEqual(page);
    }
    const used = [...homePage.sections, ...detailPage.sections].map(({ widget }) => widget);
    expect([...new Set(used)].sort()).toEqual(Object.keys(widgetSchemas).sort());
  });

  it('lists every registered widget in the section union', () => {
    const registered = Object.values(widgetSchemas).flatMap((versions) => Object.values(versions));
    expect(new Set(sectionSchema.options)).toEqual(new Set(registered));
  });

  it.each([
    ['an unknown widget', { ...hero, widget: 'videoPlayer' }],
    ['missing Arabic', { ...hero, props: { ...hero.props, title: { en: 'Invest' } } }],
    ['a data source the widget cannot use', { ...carousel, data: homePage.sections[9]?.data }],
    ['a data source on a static widget', { ...hero, data: carousel.data }],
    [
      'a limit that is too high',
      { ...carousel, data: { source: 'watchlist', params: { limit: 500 } } },
    ],
    [
      'an http link',
      { ...hero, actions: { onCtaPress: { type: 'openUrl', url: 'http://a.com' } } },
    ],
    [
      'a script link',
      { ...hero, actions: { onCtaPress: { type: 'openUrl', url: 'javascript:alert(1)' } } },
    ],
    [
      'a route without its parameter',
      { ...hero, actions: { onCtaPress: { type: 'navigate', route: { name: 'page' } } } },
    ],
    [
      'an item binding outside a list',
      { ...hero, actions: { onCtaPress: { type: 'openStock', symbol: '$item.symbol' } } },
    ],
  ])('rejects %s', (_case, section) => {
    expect(pageContentSchema.safeParse(pageWith(section)).success).toBe(false);
  });

  it('explains mistakes that involve more than one field', () => {
    expect(problemsOf(pageWith(hero, hero))).toEqual([
      { path: 'sections.1.id', message: 'Section id "hero" is used twice' },
    ]);
    expect(problemsOf(pageWith({ ...hero, actions: {} }))).toEqual([
      { path: 'sections.0.actions.onCtaPress', message: 'The button has no action' },
    ]);
    expect(
      problemsOf(pageWith({ ...hero, props: { ...hero.props, ctaLabel: undefined } })),
    ).toEqual([{ path: 'sections.0.props.ctaLabel', message: 'The button has no label' }]);
    expect(
      problemsOf({ ...detailPage, kind: 'custom', slug: 'other' }).map(({ path }) => path),
    ).toEqual(['sections.0.data', 'sections.1.data', 'sections.2.data']);
  });

  it('points at misspelt fields instead of dropping them', () => {
    const misspelt = {
      ...hero,
      props: { ...hero.props, titel: 'x' },
      actions: { ...hero.actions, onPres: {} },
      layout: { compat: { hidden: true } },
    };
    expect(problemsOf({ ...pageWith(misspelt), slugg: 'x' })).toEqual([
      { path: 'sections.0.props.titel', message: 'Unknown field' },
      { path: 'sections.0.actions.onPres', message: 'Unknown field' },
      { path: 'sections.0.layout.compat', message: 'Unknown field' },
      { path: 'slugg', message: 'Unknown field' },
    ]);
  });

  it('rejects blank and overlong text', () => {
    const titled = (ar: string) => ({ ...hero, props: { ...hero.props, title: { en: 'Hi', ar } } });
    const path = 'sections.0.props.title.ar';
    expect(problemsOf(pageWith(titled(' ')))).toEqual([{ path, message: 'Text is missing' }]);
    const long = { en: 'x'.repeat(251), ar: 'x' };
    const image = { url: 'https://a.com/x.png', alt: long };
    expect(problemsOf({ ...homePage, title: long })).toEqual([
      { path: 'title.en', message: 'At most 120 characters' },
    ]);
    expect(problemsOf(pageWith({ ...hero, props: { ...hero.props, image } }))).toEqual([
      { path: 'sections.0.props.image.alt.en', message: 'At most 250 characters' },
    ]);
    expect(problemsOf(pageWith(titled('س'.repeat(120))))).toEqual([]);
    expect(problemsOf(pageWith(titled('س'.repeat(121))))).toEqual([
      { path, message: 'At most 120 characters' },
    ]);
  });

  it.each([
    ['home', 'home', true],
    ['stockDetail', 'stock-detail', true],
    ['custom', 'investing-basics', true],
    ['home', 'start', false],
    ['custom', 'home', false],
    ['custom', 'stock-detail', false],
  ])('a %s page at "%s" is allowed: %s', (kind, slug, allowed) => {
    expect(problemsOf({ ...pageWith(hero), kind, slug })).toHaveLength(allowed ? 0 : 1);
  });

  it('cannot name a data source outside the catalogue', () => {
    expect(dataSourceSchema.safeParse({ source: 'http', params: { url: 'x' } }).success).toBe(
      false,
    );
  });

  it('allows navigation to published system pages without a database slug', () => {
    const content = pageWith({
      ...hero,
      actions: {
        onCtaPress: { type: 'navigate', route: { name: 'page', params: { slug: 'home' } } },
      },
    });
    expect(pageReleaseIssues(content as PageContent, [], [])).toEqual([]);
  });
});

describe('CMS page summaries', () => {
  it('accepts optional editor metadata used by the Content Studio list', () => {
    expect(
      pageSummarySchema.parse({
        id: '00000000-0000-4000-8000-000000000001',
        slug: 'home',
        kind: 'home',
        title: { en: 'Home', ar: 'الرئيسية' },
        draftUpdatedAt: 1,
        publishedVersion: 5,
        draftVersion: 6,
        lastEditedBy: 'Maya Ali',
      }),
    ).toMatchObject({ draftVersion: 6, lastEditedBy: 'Maya Ali' });
  });
});

describe('page API contracts', () => {
  it('accepts a published page and version after a JSON round trip', () => {
    const publishedPage = published(homePage);
    expect(pageSchema.parse(throughJson(publishedPage))).toEqual(publishedPage);
    expect(
      pageVersionSchema.parse({
        version: 7,
        status: 'published',
        content: homePage,
        publishedAt: publishedPage.publishedAt,
        publishedBy: '3f0f7c1e-8b59-4f0e-9a44-0d8f6f6c2b11',
        note: 'Initial home layout',
      }),
    ).toMatchObject({ version: 7, status: 'published' });
  });

  it('rejects malformed version metadata and unknown publish fields', () => {
    expect(pageVersionSchema.safeParse({ version: 0 }).success).toBe(false);
    expect(pageVersionSchema.safeParse({ version: 1, status: 'draft' }).success).toBe(false);
  });
});

describe('reading a page (tolerant)', () => {
  const read = (page: unknown) => {
    const result = parsePage(throughJson({ ...published(homePage), ...Object(page) }));
    if (result.status !== 'ok') throw new Error(`Page was ${result.status}`);
    return result;
  };
  const ok = (section: Section) => ({ supported: true, section });

  it.each([homePage, detailPage])('reads a valid $kind page in full', (content: PageContent) => {
    const { page, droppedActions } = read(content);
    expect(page).toEqual({ ...published(content), sections: content.sections.map(ok) });
    expect(droppedActions).toEqual([]);
  });

  it.each([
    ['unknownWidget', { ...hero, id: 'new', widget: 'videoPlayer' }],
    ['unknownWidget', { ...hero, id: 'new', widget: 'constructor' }],
    ['unknownVersion', { ...hero, id: 'new', version: 2 }],
    ['invalid', { ...hero, id: 'new', props: {} }],
    ['invalid', { ...hero, id: 'new', visibility: { country: 'AE' } }],
    ['invalid', { ...stockHeader, id: 'new' }],
    ['duplicateId', hero],
  ])('marks a section as %s and keeps its neighbours', (problem, section) => {
    const { sections } = read(pageWith(hero, section, carousel)).page;
    expect(sections).toEqual([
      ok(hero),
      { supported: false, id: section.id, widget: section.widget, problem },
      ok(carousel),
    ]);
  });

  it.each([null, 'text', 7, [], {}])('survives %j in place of a section', (junk) => {
    const { sections } = read(pageWith(junk, hero)).page;
    expect(sections).toEqual([
      { supported: false, id: null, widget: null, problem: 'invalid' },
      ok(hero),
    ]);
  });

  it('drops an action it does not know and keeps the section', () => {
    const actions = { ...carousel.actions, onItemPress: { type: 'buyNow', symbol: 'AAPL' } };
    const { page, droppedActions } = read(pageWith({ ...carousel, actions }));
    const { onPricePress } = carousel.actions as Record<string, unknown>;
    expect(page.sections).toMatchObject([
      { supported: true, section: { id: 'movers', actions: { onPricePress } } },
    ]);
    expect(page.sections[0]).not.toHaveProperty('section.actions.onItemPress');
    expect(droppedActions).toEqual([{ sectionId: 'movers', event: 'onItemPress' }]);
  });

  it('removes a button whose action it does not know', () => {
    const actions = { onCtaPress: { type: 'buyNow' } };
    const { page, droppedActions } = read(pageWith({ ...hero, actions }));
    expect(page.sections).toMatchObject([
      { supported: true, section: { id: 'hero', actions: {} } },
    ]);
    expect(page.sections[0]).not.toHaveProperty('section.props.ctaLabel');
    expect(droppedActions).toEqual([{ sectionId: 'hero', event: 'onCtaPress' }]);
  });

  it('reads two versions of one widget side by side', () => {
    const spacerV1 = widgetSchemas.spacer[1];
    const spacerV2 = spacerV1.extend({
      version: z.literal(2),
      props: z.object({ height: z.int() }),
    });
    // The union that widgets.ts tells you to write must build and pick the right version.
    const union = z.discriminatedUnion('widget', [
      z.discriminatedUnion('version', [spacerV1, spacerV2]),
      widgetSchemas.divider[1],
    ]);
    const v1 = homePage.sections.find(({ widget }) => widget === 'spacer');
    const v2 = { ...v1, id: 'gap2', version: 2, props: { height: 12 } };
    expect([v1, v2].map((section) => union.parse(section))).toEqual([v1, v2]);

    const registry = { spacer: { 1: spacerV1, 2: spacerV2 } } as unknown as WidgetRegistry;
    const page = published({ ...homePage, sections: [v1, v2] as Section[] });
    const newApp = parsePage(page, registry);
    const oldApp = parsePage(page);
    expect(newApp).toMatchObject({
      page: { sections: [{ supported: true }, { supported: true }] },
    });
    expect(oldApp).toMatchObject({
      page: { sections: [{ supported: true }, { supported: false, problem: 'unknownVersion' }] },
    });
  });

  it('ignores optional props added later', () => {
    const newer = { ...hero, props: { ...hero.props, badge: 'New' } };
    expect(read(pageWith(newer)).page.sections).toEqual([ok(hero)]);
  });

  it('tells a page that is too new from a broken one', () => {
    expect(parsePage({ schemaVersion: 2, blocks: [] })).toEqual({ status: 'tooNew' });
    expect(parsePage({ ...published(homePage), title: undefined })).toEqual({ status: 'invalid' });
    for (const junk of [null, undefined, 'page', [], {}]) {
      expect(parsePage(junk)).toEqual({ status: 'invalid' });
    }
  });
});
