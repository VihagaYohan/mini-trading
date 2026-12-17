import type { Page, PageContent, Quote, Section, User } from '../src/index';

export const quote: Quote = {
  symbol: 'AAPL',
  price: 189.2,
  previousClose: 186.95,
  open: 187.1,
  high: 190.05,
  low: 186.4,
  volume: 1_200_000,
  time: 1_766_000_000_000,
};

export const user: User = {
  id: '3f0f7c1e-8b59-4f0e-9a44-0d8f6f6c2b11',
  email: 'maya@example.com',
  name: 'Maya Ali',
  pictureUrl: null,
  role: 'user',
};

const text = (en: string) => ({ en, ar: `${en} (ar)` });
const base = { version: 1, data: null, props: {}, actions: {} } as const;

export const hero: Section = {
  ...base,
  id: 'hero',
  widget: 'heroBanner',
  props: {
    title: text('Invest'),
    image: { url: 'https://cdn.example.com/hero.png', alt: text('Coins') },
    ctaLabel: text('Browse'),
  },
  actions: { onCtaPress: { type: 'navigate', route: { name: 'markets' } } },
  visibility: { audience: 'guests', locales: ['en'], flag: 'cms-home' },
  layout: { compact: { width: 'full' }, expanded: { width: 'half', hidden: false } },
};

export const carousel: Section = {
  ...base,
  id: 'movers',
  widget: 'stockCarousel',
  data: { source: 'topMovers', params: { limit: 5, direction: 'gainers' } },
  actions: {
    onItemPress: { type: 'openStock', symbol: '$item.symbol' },
    onPricePress: {
      type: 'navigate',
      route: { name: 'stock', params: { symbol: '$item.symbol' } },
    },
  },
};

export const stockHeader: Section = {
  ...base,
  id: 'header',
  widget: 'stockHeader',
  data: { source: 'stockQuote', params: { symbol: '$route.symbol' } },
};

const pageBase = {
  schemaVersion: 1,
  title: text('Page'),
} as const;

/** What the API adds on publish. */
export const published = (content: PageContent): Page => ({
  ...content,
  version: 7,
  publishedAt: 1_766_000_000_000,
});

export const homePage: PageContent = {
  ...pageBase,
  slug: 'home',
  kind: 'home',
  sections: [
    hero,
    carousel,
    {
      ...base,
      id: 'promo',
      widget: 'promoCard',
      props: { title: text('Learn'), tone: 'brand' },
      actions: { onPress: { type: 'openUrl', url: 'https://example.com/learn' } },
    },
    { ...base, id: 'text', widget: 'richText', props: { markdown: text('**Hi**') } },
    { ...base, id: 'header', widget: 'sectionHeader', props: { title: text('Movers') } },
    { ...base, id: 'line', widget: 'divider' },
    { ...base, id: 'gap', widget: 'spacer', props: { size: 'md' } },
    {
      ...base,
      id: 'tabs',
      widget: 'marketMovers',
      data: { source: 'topMovers', params: { limit: 5 } },
    },
    {
      ...base,
      id: 'mine',
      widget: 'watchlistSummary',
      data: { source: 'watchlist', params: { limit: 5 } },
      actions: { onPricePress: { type: 'toggleWatchlist', symbol: '$item.symbol' } },
    },
    {
      ...base,
      id: 'index',
      widget: 'marketSummary',
      data: { source: 'marketSummary', params: {} },
    },
  ],
};

export const detailPage: PageContent = {
  ...pageBase,
  slug: 'stock-detail',
  kind: 'stockDetail',
  sections: [
    stockHeader,
    {
      ...base,
      id: 'chart',
      widget: 'priceChart',
      data: { source: 'stockHistory', params: { symbol: '$route.symbol', range: '1D' } },
    },
    {
      ...base,
      id: 'stats',
      widget: 'keyStats',
      data: { source: 'stockQuote', params: { symbol: '$route.symbol' } },
    },
  ],
};
