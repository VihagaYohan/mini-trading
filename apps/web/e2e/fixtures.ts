import type { Page, Route } from '@playwright/test';

const BASE_TIME = 1_700_000_000_000;

const appleQuote = {
  symbol: 'AAPL',
  price: 189.2,
  previousClose: 187,
  open: 188,
  high: 190,
  low: 186,
  volume: 1_200_000,
  time: BASE_TIME,
};

const microsoftQuote = {
  symbol: 'MSFT',
  price: 420.5,
  previousClose: 418,
  open: 419,
  high: 422,
  low: 416,
  volume: 980_000,
  time: BASE_TIME,
};

const appleStock = {
  symbol: 'AAPL',
  name: 'Apple Inc.',
  exchange: 'NASDAQ',
  logoUrl: null,
};

const microsoftStock = {
  symbol: 'MSFT',
  name: 'Microsoft Corporation',
  exchange: 'NASDAQ',
  logoUrl: null,
};

const appleCandles = [
  { time: BASE_TIME - 7_200_000, open: 187, high: 188, low: 186, close: 187.5, volume: 20_000 },
  { time: BASE_TIME - 3_600_000, open: 187.5, high: 190, low: 187, close: 189.2, volume: 30_000 },
];

const cmsHomePage: Page = {
  schemaVersion: 1,
  slug: 'home',
  kind: 'home',
  title: { en: 'CMS Discover', ar: 'اكتشف' },
  version: 1,
  publishedAt: BASE_TIME,
  sections: [
    {
      id: 'welcome',
      widget: 'heroBanner',
      version: 1,
      props: {
        title: { en: 'Build your portfolio', ar: 'ابنِ محفظتك' },
        body: { en: 'Explore the market with Mini Trade.', ar: 'استكشف السوق مع ميني تريد.' },
        ctaLabel: { en: 'View markets', ar: 'عرض الأسواق' },
      },
      data: null,
      actions: { onCtaPress: { type: 'navigate', route: { name: 'markets' } } },
    },
  ],
};

function jsonResponse(route: Route, body: unknown) {
  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify(body),
  });
}

export async function mockMarketApi(page: Page) {
  await page.route('http://e2e.test/**', async (route) => {
    const { pathname, searchParams } = new URL(route.request().url());

    if (route.request().method() !== 'GET') {
      await route.abort();
      return;
    }

    if (pathname === '/stocks') {
      await jsonResponse(route, {
        items: [
          { stock: appleStock, quote: appleQuote, sparkline: [187, 187.5, 188, 189.2] },
          { stock: microsoftStock, quote: microsoftQuote, sparkline: [418, 419, 420, 420.5] },
        ],
      });
      return;
    }

    if (pathname === '/pages/home') {
      await jsonResponse(route, cmsHomePage);
      return;
    }

    if (pathname === '/stocks/AAPL') {
      await jsonResponse(route, { stock: appleStock, quote: appleQuote });
      return;
    }

    if (pathname === '/stocks/MSFT') {
      await jsonResponse(route, { stock: microsoftStock, quote: microsoftQuote });
      return;
    }

    if (pathname === '/stocks/AAPL/candles' && searchParams.get('range') === '1D') {
      await jsonResponse(route, { symbol: 'AAPL', range: '1D', candles: appleCandles });
      return;
    }

    await route.fulfill({ status: 404, body: 'Not found' });
  });
}
