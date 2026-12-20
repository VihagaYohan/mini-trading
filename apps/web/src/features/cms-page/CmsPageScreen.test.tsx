import type { ReactElement } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@sarwa/ui';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { CmsPageScreen } from './CmsPageScreen';

const mocks = vi.hoisted(() => ({
  page: vi.fn(),
  online: { value: true },
  track: vi.fn(),
  refetch: vi.fn(),
}));
const mockMocks = mocks;
vi.mock('@mini/core/page-client', () => ({
  usePage: () => mockMocks.page(),
  isPageMissing: (error: { status?: number } | null) => error?.status === 404,
}));
vi.mock('@mini/core/market', () => ({
  useStocks: () => ({
    data: {
      items: [
        {
          stock: { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'SIM', logoUrl: null },
          quote: {
            symbol: 'AAPL',
            price: 105,
            previousClose: 100,
            open: 100,
            high: 105,
            low: 100,
            volume: 1,
            time: 1,
          },
          sparkline: [100, 105],
        },
      ],
    },
    isPending: false,
    isError: false,
    isRefetching: false,
    refetch: vi.fn(),
  }),
}));
vi.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@/providers/analytics', () => ({
  useAnalytics: () => ({
    track: mockMocks.track,
  }),
}));
vi.mock('@/providers/i18n', () => ({
  useAppI18n: () => ({ locale: 'en', t: (key: string) => key }),
}));
vi.mock('@/providers/market', () => ({ useMarketClient: () => ({}) }));
vi.mock('@/providers/page', () => ({ usePageClient: () => ({}) }));
vi.mock('@/providers/query', () => ({
  useOnline: () => mockMocks.online.value,
  useRestoringCache: () => false,
}));
vi.mock('@/providers/socket', () => ({
  useLiveQuote: () => undefined,
  useLiveQuotes: (symbols: string[]) => symbols.map(() => undefined),
  useQuoteSubscription: vi.fn(),
  useSocketStatus: () => 'connected',
  usePageListening: vi.fn(),
}));
vi.mock('@/providers/watchlist', () => ({
  useWatchlist: () => ({ data: { items: [{ symbol: 'AAPL' }] } }),
  useWatchlistClient: () => ({}),
  useWatchlistToggle: () => ({ mutate: vi.fn(), isPending: false }),
}));

const text = (en: string) => ({ en, ar: en });
const home = {
  schemaVersion: 1,
  slug: 'home',
  kind: 'home',
  version: 3,
  publishedAt: 1,
  title: text('Discover'),
  sections: [
    {
      id: 'hero',
      widget: 'heroBanner',
      version: 1,
      props: { title: text('Investing basics') },
      data: null,
      actions: {},
    },
    {
      id: 'watchlist',
      widget: 'watchlistSummary',
      version: 1,
      props: { title: text('Your watchlist') },
      data: { source: 'watchlist', params: { limit: 5 } },
      actions: {},
      layout: { compact: { width: 'half' } },
    },
    { id: 'future', widget: 'confetti', version: 1, props: {}, data: null, actions: {} },
  ],
};

const query = (overrides: object) => ({
  data: undefined,
  error: null,
  isPending: false,
  isFetching: false,
  isError: false,
  isFallback: false,
  fetchStatus: 'idle',
  refetch: mocks.refetch,
  ...overrides,
});

const renderScreen = (fallback?: ReactElement) =>
  render(
    <ThemeProvider theme="light" language="en">
      <CmsPageScreen slug="home" fallback={fallback} />
    </ThemeProvider>,
  );

beforeEach(() => {
  mocks.online.value = true;
  mocks.track.mockClear();
  mocks.refetch.mockClear();
});
afterEach(cleanup);

it('renders the page from its sections, and reports the widget it cannot show', async () => {
  mocks.page.mockReturnValue(query({ data: home }));
  renderScreen();
  expect(screen.getByRole('heading', { level: 1, name: /^home\.greeting\./ })).toBeTruthy();
  expect(screen.getByText('Investing basics')).toBeTruthy();
  expect(screen.getByTestId('cms-stock-AAPL')).toBeTruthy();
  // The CMS sets each section's width per size class; the rest are full width.
  expect(screen.getByTestId('cms-stock-AAPL').closest('.cms-grid__cell--half')).toBeTruthy();
  expect(screen.getByText('Investing basics').closest('.cms-grid__cell--full')).toBeTruthy();
  expect(mocks.track).toHaveBeenCalledWith(
    'cms_section_skipped',
    expect.objectContaining({ id: 'future', reason: 'unknownWidget' }),
  );
});

it('reports a skipped section once per published version, not on every render', async () => {
  mocks.page.mockReturnValue(query({ data: home }));
  const { rerender } = renderScreen();
  rerender(
    <ThemeProvider theme="light" language="en">
      <CmsPageScreen slug="home" />
    </ThemeProvider>,
  );
  expect(mocks.track.mock.calls.filter(([event]) => event === 'cms_section_skipped')).toHaveLength(
    1,
  );
});

it('keeps the last good page offline, under the offline banner', async () => {
  mocks.online.value = false;
  mocks.page.mockReturnValue(query({ data: home, isError: true, isFallback: true }));
  renderScreen();
  expect(screen.getByText('errors.offline')).toBeTruthy();
  expect(screen.getByText('Investing basics')).toBeTruthy();
});

it('offers a retry when there is no copy at all', async () => {
  mocks.page.mockReturnValue(query({ isError: true, error: new Error('network') }));
  renderScreen();
  fireEvent.click(screen.getByRole('button', { name: 'common.retry' }));
  expect(mocks.refetch).toHaveBeenCalled();
});

it('says a page that is not published is not found', async () => {
  mocks.page.mockReturnValue(query({ isError: true, error: { status: 404 } }));
  renderScreen();
  expect(screen.getByText('errors.notFoundTitle')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'common.retry' })).toBeNull();
});

it('shows the code-built screen when the page cannot load and there is one', async () => {
  mocks.page.mockReturnValue(query({ isError: true, error: { status: 500 } }));
  renderScreen(<p>Code-built home</p>);
  expect(screen.getByText('Code-built home')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'common.retry' })).toBeNull();
});
