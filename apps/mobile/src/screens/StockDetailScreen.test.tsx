import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@sarwa/ui';
import { beforeEach, expect, it, jest } from '@jest/globals';

import { StockDetailScreen } from './StockDetailScreen';

const useStock = (jest.requireMock('@mini/core/market') as { useStock: jest.Mock }).useStock;
const useHistory = (jest.requireMock('@mini/core/market') as { useHistory: jest.Mock }).useHistory;
const mockAnalytics = (
  jest.requireMock('@/providers/analytics') as { analytics: { track: jest.Mock } }
).analytics;
const refetch = jest.fn();

jest.mock('@mini/core/market', () => ({
  chartPointsOf: (candles: Array<{ time: number; close: number }>) =>
    candles.map(({ time, close }) => ({ time, price: close })),
  quoteChangeOf: (quote: { price: number; previousClose: number }) => ({
    absolute: quote.price - quote.previousClose,
    ratio: (quote.price - quote.previousClose) / quote.previousClose,
    direction: quote.price >= quote.previousClose ? 'up' : 'down',
  }),
  useHistory: jest.fn(),
  useStock: jest.fn(),
}));
jest.mock('@mini/core/i18n', () => ({
  formatCompactNumber: (value: number) => String(value),
  formatPercent: (value: number) => `${value * 100}%`,
  formatPercentChange: (value: number) => `${value * 100}%`,
  formatPrice: (value: number) => `$${value.toFixed(2)}`,
  formatPriceChange: (value: number) => `$${value.toFixed(2)}`,
}));
jest.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ symbol: 'AAPL' }),
  useRouter: () => ({ back: jest.fn() }),
}));
jest.mock('@/providers/analytics', () => ({
  analytics: { track: jest.fn() },
  useAnalytics: () =>
    (jest.requireMock('@/providers/analytics') as { analytics: { track: jest.Mock } }).analytics,
}));
jest.mock('@/providers/i18n', () => ({
  useAppI18n: () => ({
    locale: 'en',
    t: (key: string, values?: Record<string, string>) =>
      values ? `${key} ${Object.values(values).join(' ')}` : key,
  }),
}));
jest.mock('@/providers/market', () => ({ useMarketClient: () => ({}) }));
jest.mock('@/providers/socket', () => ({
  useLiveQuote: () => undefined,
  useQuoteSubscription: jest.fn(),
  useSocketStatus: () => 'connected',
}));
jest.mock('@/providers/watchlist', () => ({
  useWatchlist: () => ({ data: { items: [] } }),
  useWatchlistClient: () => ({}),
  useWatchlistToggle: () => ({ mutate: jest.fn(), isPending: false }),
}));

const detail = {
  stock: { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', logoUrl: null },
  quote: {
    symbol: 'AAPL',
    price: 189.2,
    previousClose: 187,
    open: 188,
    high: 190,
    low: 186,
    volume: 1200,
    time: 1,
  },
};

function renderScreen() {
  return render(
    <ThemeProvider theme="light" language="en">
      <StockDetailScreen symbol="AAPL" />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  refetch.mockReset();
  mockAnalytics.track.mockReset();
  useHistory.mockReturnValue({
    data: undefined,
    isPending: true,
    isError: false,
    isFetching: true,
    refetch,
  });
});

it('keeps the stock identity visible while detail and chart data load', async () => {
  useStock.mockReturnValue({ data: undefined, isPending: true, isError: false, refetch });
  await renderScreen();
  expect(screen.getByTestId('stock-header')).toBeOnTheScreen();
  expect(screen.getByTestId('stock-chart')).toBeOnTheScreen();
});

it('shows a retryable detail error', async () => {
  useStock.mockReturnValue({ data: undefined, isPending: false, isError: true, refetch });
  await renderScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'common.retry' }));
  expect(refetch).toHaveBeenCalledTimes(1);
});

it('shows chart errors and records range changes', async () => {
  useStock.mockReturnValue({ data: detail, isPending: false, isError: false, refetch });
  useHistory.mockReturnValue({
    data: { candles: [] },
    isPending: false,
    isError: true,
    isFetching: false,
    refetch,
  });
  await renderScreen();
  expect(screen.getByText('stock.chart.errorTitle')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'stock.range.1W' }));
  expect(mockAnalytics.track).toHaveBeenCalledWith('range_changed', {
    symbol: 'AAPL',
    range: '1W',
  });
});
