import { describe, expect, it } from 'vitest';
import {
  type Page,
  type Route,
  type Section,
  buildPath,
  dataSourceSchema,
  matchPath,
  pageSchema,
  parsePage,
  sectionSchema,
  widgetSchemas,
} from '../src/index';
import { carousel, detailPage, hero, homePage, stockHeader } from './fixtures';

const throughJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value));
const pageWith = (...sections: unknown[]) => ({ ...homePage, sections });
const problemsOf = (page: unknown) =>
  (pageSchema.safeParse(page).error?.issues ?? []).map(({ path, message }) => ({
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

describe('publishing a page (strict)', () => {
  it('accepts pages that together use every widget, unchanged after JSON', () => {
    for (const page of [homePage, detailPage]) {
      expect(pageSchema.parse(throughJson(page))).toEqual(page);
    }
    const used = [...homePage.sections, ...detailPage.sections].map(({ widget }) => widget);
    expect([...new Set(used)].sort()).toEqual(Object.keys(widgetSchemas).sort());
  });

  it('lists every registered widget in the section union', () => {
    const inUnion = sectionSchema.options.map(({ shape }) => shape.widget.value);
    expect([...inUnion].sort()).toEqual(Object.keys(widgetSchemas).sort());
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
    expect(pageSchema.safeParse(pageWith(section)).success).toBe(false);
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
    expect(problemsOf({ ...detailPage, kind: 'custom' }).map(({ path }) => path)).toEqual([
      'sections.0.data',
      'sections.1.data',
      'sections.2.data',
    ]);
  });

  it('cannot name a data source outside the catalogue', () => {
    expect(dataSourceSchema.safeParse({ source: 'http', params: { url: 'x' } }).success).toBe(
      false,
    );
  });
});

describe('reading a page (tolerant)', () => {
  const read = (page: unknown) => {
    const result = parsePage(throughJson(page));
    if (result.status !== 'ok') throw new Error(`Page was ${result.status}`);
    return result;
  };
  const ok = (section: Section) => ({ supported: true, section });

  it.each([homePage, detailPage])('reads a valid $kind page in full', (page: Page) => {
    const { page: result, droppedActions } = read(page);
    expect(result).toEqual({ ...page, sections: page.sections.map(ok) });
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

  it('ignores optional props added later', () => {
    const newer = { ...hero, props: { ...hero.props, badge: 'New' } };
    expect(read(pageWith(newer)).page.sections).toEqual([ok(hero)]);
  });

  it('tells a page that is too new from a broken one', () => {
    expect(parsePage({ schemaVersion: 2, blocks: [] })).toEqual({ status: 'tooNew' });
    expect(parsePage({ ...homePage, title: undefined })).toEqual({ status: 'invalid' });
    for (const junk of [null, undefined, 'page', [], {}]) {
      expect(parsePage(junk)).toEqual({ status: 'invalid' });
    }
  });
});
