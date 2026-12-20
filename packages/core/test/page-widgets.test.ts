// @vitest-environment happy-dom
import type { StockListItem } from '@mini/contracts';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement as h, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageRenderer } from '../src/page';
import {
  createWidgetRegistry,
  selectSectionStocks,
  type PageWidgetServices,
  type PageWidgetViews,
} from '../src/page-widgets';

afterEach(cleanup);

const item = (symbol: string, price: number, previousClose = 100): StockListItem => ({
  stock: { symbol, name: `${symbol} Inc.`, exchange: 'SIM', logoUrl: null },
  quote: { symbol, price, previousClose, open: 100, high: price, low: price, volume: 1, time: 0 },
  sparkline: [previousClose, price],
});
const market = [item('AAPL', 105), item('MSFT', 95), item('NVDA', 110), item('TSLA', 100)];

describe('selectSectionStocks', () => {
  it('picks movers by direction and size, and both ways without one', () => {
    const movers = (direction?: 'gainers' | 'losers') =>
      selectSectionStocks(
        { source: 'topMovers', params: { limit: 5, direction } },
        market,
        new Set(),
      ).map((stock) => stock.stock.symbol);
    expect(movers('gainers')).toEqual(['NVDA', 'AAPL']);
    expect(movers('losers')).toEqual(['MSFT']);
    expect(movers()).toEqual(['NVDA', 'AAPL', 'MSFT']);
  });

  it('keeps the editor order of featured stocks and the saved ones of the watchlist', () => {
    const symbols = (source: Parameters<typeof selectSectionStocks>[0]) =>
      selectSectionStocks(source, market, new Set(['TSLA', 'AAPL'])).map((s) => s.stock.symbol);
    expect(
      symbols({ source: 'featuredStocks', params: { symbols: ['TSLA', 'ZZZZ', 'AAPL'] } }),
    ).toEqual(['TSLA', 'AAPL']);
    expect(symbols({ source: 'watchlist', params: { limit: 1 } })).toEqual(['AAPL']);
  });
});

// Plain views: each shows what it was given, so the test reads the binding's output.
const text = (value: string | undefined) => (value ? h('p', null, value) : null);
const views = {
  HeroBanner: (p: { title: string; action?: { label: string; onPress(): void } }) =>
    h(
      'section',
      null,
      text(p.title),
      p.action && h('button', { onClick: p.action.onPress }, p.action.label),
    ),
  PromoCard: () => null,
  RichText: (p: { blocks: readonly unknown[] }) => text(`${p.blocks.length} paragraphs`),
  SectionHeader: (p: { title: string }) => text(p.title),
  Divider: () => h('hr'),
  Spacer: () => null,
  StockList: (p: {
    accessibilityLabel: string;
    symbols: readonly string[];
    renderItem(symbol: string): ReactNode;
    loading?: boolean;
    empty?: { title: string };
  }) =>
    p.loading
      ? text('loading')
      : p.symbols.length
        ? h('ul', { 'aria-label': p.accessibilityLabel }, p.symbols.map(p.renderItem))
        : text(p.empty?.title),
  StockCards: () => null,
  MarketMovers: () => null,
  // Throws, to show that a failing section leaves the others.
  MarketSummaryCard: () => {
    throw new Error('broken view');
  },
  StockRow: (p: { symbol: string; priceText: string; onPress(): void }) =>
    h('li', null, h('button', { onClick: p.onPress }, `${p.symbol} ${p.priceText}`)),
  StockCard: () => null,
} as unknown as PageWidgetViews;

function services(overrides: Partial<PageWidgetServices> = {}): PageWidgetServices {
  return {
    useI18n: () => ({ t: ((key: string) => key) as never, locale: 'en' }),
    useStocks: () => ({
      data: { items: market },
      isPending: false,
      isError: false,
      isRefetching: false,
      refetch: vi.fn(),
    }),
    useWatchlist: () => ({ saved: new Set(['AAPL', 'MSFT']), toggle: vi.fn(), pending: false }),
    useLiveQuote: () => undefined,
    useLiveQuotes: (symbols) => symbols.map(() => undefined),
    useQuoteSubscription: vi.fn(),
    usePricesStale: () => false,
    useSizeClass: () => 'compact',
    openUrl: vi.fn(),
    ...overrides,
  };
}

const localized = (en: string) => ({ en, ar: en });
const page = (sections: unknown[]) => ({
  slug: 'home',
  kind: 'home',
  version: 1,
  publishedAt: 1,
  schemaVersion: 1,
  title: localized('Discover'),
  sections,
});

function renderPage(sections: unknown[], deps = services(), onAction = vi.fn()) {
  const renderer = new PageRenderer(createWidgetRegistry(views, deps));
  const result = renderer.render(
    page(sections),
    { locale: 'en', audience: 'guests' },
    { onAction },
  );
  if (result.status !== 'ok') throw new Error(result.status);
  render(h('main', null, ...result.sections.map(({ id, view }) => h('div', { key: id }, view))));
  return { result, onAction };
}

const watchlistSection = {
  id: 'watchlist',
  widget: 'watchlistSummary',
  version: 1,
  props: { title: localized('Your watchlist') },
  data: { source: 'watchlist', params: { limit: 5 } },
  actions: { onItemPress: { type: 'openStock', symbol: '$item.symbol' } },
};

describe('createWidgetRegistry', () => {
  it('binds CMS props and only shows a button when the CMS set its action', () => {
    renderPage([
      {
        id: 'hero',
        widget: 'heroBanner',
        version: 1,
        props: { title: localized('Investing basics'), ctaLabel: localized('Browse') },
        data: null,
        actions: {},
      },
      {
        id: 'text',
        widget: 'richText',
        version: 1,
        props: { markdown: localized('One.\n\nTwo **bold**.') },
        data: null,
        actions: {},
      },
    ]);
    expect(screen.getByText('Investing basics')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Browse' })).toBeNull();
    expect(screen.getByText('2 paragraphs')).toBeTruthy();
  });

  it('lists the section stocks with live prices, subscribes to them and opens one', () => {
    const deps = services({
      useLiveQuote: (symbol) =>
        symbol === 'AAPL' ? { ...market[0]!.quote, price: 120 } : undefined,
    });
    const { onAction } = renderPage([watchlistSection], deps);
    expect(deps.useQuoteSubscription).toHaveBeenCalledWith(['AAPL', 'MSFT']);
    const aapl = screen.getByRole('button', { name: 'AAPL $120.00' });
    fireEvent.click(aapl);
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({ action: { type: 'openStock', symbol: 'AAPL' } }),
    );
  });

  it('shows the empty watchlist, and keeps the page when one section throws', () => {
    const onSectionError = vi.fn();
    renderPage(
      [
        watchlistSection,
        {
          ...watchlistSection,
          id: 'broken',
          widget: 'marketSummary',
          data: { source: 'marketSummary', params: {} },
          actions: {},
        },
      ],
      services({
        useWatchlist: () => ({ saved: new Set(), toggle: vi.fn(), pending: false }),
        onSectionError,
      }),
    );
    expect(screen.getByText('watchlist.empty.title')).toBeTruthy();
    expect(onSectionError).toHaveBeenCalledWith(expect.anything(), 'broken');
  });
});
