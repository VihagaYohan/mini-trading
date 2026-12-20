import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider, ToastProvider } from '@sarwa/ui';
import { beforeEach, expect, it, jest } from '@jest/globals';

import { WatchlistScreen } from './WatchlistScreen';

const useStocks = (jest.requireMock('@mini/core/market') as { useStocks: jest.Mock }).useStocks;
const useWatchlist = (jest.requireMock('@/providers/watchlist') as { useWatchlist: jest.Mock })
  .useWatchlist;
const refetch = jest.fn();
const mockMutate = jest.fn((_input: unknown, options?: { onSuccess?: () => void }) =>
  options?.onSuccess?.(),
);
const mockUndo = jest.fn();
const mockPush = jest.fn();
const mockNavigate = jest.fn();

jest.mock('@mini/core/market', () => ({
  quoteChangeOf: (quote: (typeof stock)['quote']) => ({
    absolute: quote.price - quote.previousClose,
    ratio: (quote.price - quote.previousClose) / quote.previousClose,
    direction: quote.price >= quote.previousClose ? 'up' : 'down',
  }),
  useStocks: jest.fn(),
}));
jest.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate, replace: jest.fn() }),
}));
jest.mock('@/providers/session', () => ({ useSession: () => ({ status: 'guest', user: null }) }));
jest.mock('@/providers/analytics', () => ({ useAnalytics: () => ({ track: jest.fn() }) }));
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
  useWatchlist: jest.fn(),
  useWatchlistClient: () => ({}),
  useWatchlistToggle: () => ({ mutate: mockMutate, undo: mockUndo, isPending: false }),
}));

const stock = {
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
  sparkline: [187, 188, 189.2],
};

function renderScreen() {
  return render(
    <ThemeProvider theme="light" language="en">
      <ToastProvider closeLabel="common.close">
        <WatchlistScreen />
      </ToastProvider>
    </ThemeProvider>,
  );
}

const loaded = { data: { items: [stock] }, isPending: false, isError: false, refetch };

beforeEach(() => {
  refetch.mockReset();
  mockMutate.mockClear();
  mockUndo.mockReset();
  mockPush.mockReset();
  mockNavigate.mockReset();
  useStocks.mockReturnValue(loaded);
  useWatchlist.mockReturnValue({
    data: { items: [{ symbol: 'AAPL' }] },
    isPending: false,
    refetch,
  });
});

it('lists saved stocks in saved order and tells guests where the list lives', async () => {
  await renderScreen();
  expect(screen.getByTestId('watchlist-row-AAPL')).toBeTruthy();
  expect(screen.getByText('watchlist.guest')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'auth.signIn' }));
  expect(mockPush).toHaveBeenCalledWith('/sign-in');
});

it('confirms a removal with a toast whose Undo reverts it', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByLabelText('watchlist.starLabel AAPL'));
  expect(mockMutate.mock.calls[0]?.[0]).toEqual({ symbol: 'AAPL', enabled: false });
  expect(screen.getByText('watchlist.removed Apple Inc.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'common.undo' }));
  expect(mockUndo).toHaveBeenCalledTimes(1);
});

it('leads an empty list to Markets', async () => {
  useWatchlist.mockReturnValue({ data: { items: [] }, isPending: false, refetch });
  await renderScreen();
  expect(screen.getByTestId('watchlist-empty')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'watchlist.empty.action' }));
  expect(mockNavigate).toHaveBeenCalledWith('/markets');
});

it('offers retry when the list cannot load', async () => {
  useWatchlist.mockReturnValue({ data: undefined, isPending: false, isError: true, refetch });
  await renderScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'common.retry' }));
  expect(refetch).toHaveBeenCalledTimes(2);
});
