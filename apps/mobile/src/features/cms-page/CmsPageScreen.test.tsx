import { fireEvent, render, screen } from '@testing-library/react-native';
import { darkTheme } from '@sarwa/tokens';
import { ThemeProvider } from '@sarwa/ui';
import { beforeEach, expect, it, jest } from '@jest/globals';

import { StyleSheet } from 'react-native';

import { CmsPageScreen } from './CmsPageScreen';

// `mock` names may be read inside the factories below, when the screen calls them.
const mocks = {
  page: jest.fn(),
  online: { value: true },
  track: jest.fn(),
  refetch: jest.fn(),
  theme: { value: 'light' as 'light' | 'dark' },
};
const mockMocks = mocks;
jest.mock('@mini/core/page-client', () => ({
  usePage: () => mockMocks.page(),
  isPageMissing: (error: { status?: number } | null) => error?.status === 404,
}));
jest.mock('@mini/core/market', () => ({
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
    refetch: jest.fn(),
  }),
}));
jest.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ refetchQueries: jest.fn(async () => {}) }),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn() } }));
jest.mock('@/providers/analytics', () => ({
  useAnalytics: () => ({
    track: mockMocks.track,
  }),
}));
jest.mock('@/providers/i18n', () => ({
  useAppI18n: () => ({ locale: 'en', t: (key: string) => key }),
}));
jest.mock('@/providers/market', () => ({ useMarketClient: () => ({}) }));
jest.mock('@/providers/theme', () => ({
  useAppTheme: () => ({ theme: mockMocks.theme.value }),
}));
jest.mock('@/providers/page', () => ({ usePageClient: () => ({}) }));
jest.mock('@/providers/query', () => ({
  useOnline: () => mockMocks.online.value,
  useRestoringCache: () => false,
}));
jest.mock('@/providers/session', () => ({ useSession: () => ({ status: 'guest' }) }));
jest.mock('@/providers/socket', () => ({
  useLiveQuote: () => undefined,
  useLiveQuotes: (symbols: string[]) => symbols.map(() => undefined),
  useQuoteSubscription: jest.fn(),
  useSocketStatus: () => 'connected',
  usePageListening: jest.fn(),
}));
jest.mock('@/providers/watchlist', () => ({
  useWatchlist: () => ({ data: { items: [{ symbol: 'AAPL' }] } }),
  useWatchlistClient: () => ({}),
  useWatchlistToggle: () => ({ mutate: jest.fn(), isPending: false }),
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

const renderScreen = (theme: 'light' | 'dark' = 'light') =>
  render(
    <ThemeProvider theme={theme} language="en">
      <CmsPageScreen slug="home" />
    </ThemeProvider>,
  );

beforeEach(() => {
  mocks.online.value = true;
  mocks.theme.value = 'light';
  mocks.track.mockClear();
  mocks.refetch.mockClear();
});

it('renders the page from its sections, and reports the widget it cannot show', async () => {
  mocks.page.mockReturnValue(query({ data: home }));
  await renderScreen();
  expect(screen.getByRole('header', { name: /^home\.greeting\./ })).toBeTruthy();
  expect(screen.getByText('Investing basics')).toBeTruthy();
  expect(screen.getByTestId('cms-stock-AAPL')).toBeTruthy();
  expect(mocks.track).toHaveBeenCalledWith(
    'cms_section_skipped',
    expect.objectContaining({ id: 'future', reason: 'unknownWidget' }),
  );
});

it('reports a skipped section once per published version, not on every render', async () => {
  mocks.page.mockReturnValue(query({ data: home }));
  const { rerender } = await renderScreen();
  await rerender(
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
  await renderScreen();
  expect(screen.getByText('errors.offline')).toBeTruthy();
  expect(screen.getByText('Investing basics')).toBeTruthy();
});

it('offers a retry when there is no copy at all', async () => {
  mocks.page.mockReturnValue(query({ isError: true, error: new Error('network') }));
  await renderScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'common.retry' }));
  expect(mocks.refetch).toHaveBeenCalled();
});

it('says a page that is not published is not found', async () => {
  mocks.page.mockReturnValue(query({ isError: true, error: { status: 404 } }));
  await renderScreen();
  expect(screen.getByText('errors.notFoundTitle')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'common.retry' })).toBeNull();
});

it('draws the error state and pull to refresh in the dark theme', async () => {
  mocks.theme.value = 'dark';
  mocks.page.mockReturnValue(query({ isError: true, error: new Error('network') }));
  const { unmount } = await renderScreen('dark');
  expect(StyleSheet.flatten(screen.getByText('errors.generic').props.style).color).toBe(
    darkTheme.color.textPrimary,
  );
  await unmount();

  mocks.page.mockReturnValue(query({ data: home }));
  await renderScreen('dark');
  expect(screen.getByTestId('cms-page-home').props.refreshControl.props).toMatchObject({
    tintColor: darkTheme.color.textMuted,
    colors: [darkTheme.color.brandPrimary],
    progressBackgroundColor: darkTheme.color.bgSurfaceRaised,
  });
});
