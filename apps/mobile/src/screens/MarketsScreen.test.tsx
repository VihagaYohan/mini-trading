import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@sarwa/ui';
import { beforeEach, expect, it, jest } from '@jest/globals';

import { MarketsScreen } from './MarketsScreen';

const useStocks = (jest.requireMock('@mini/core/market') as { useStocks: jest.Mock }).useStocks;
const useWatchlist = (jest.requireMock('@/providers/watchlist') as { useWatchlist: jest.Mock })
  .useWatchlist;
const refetch = jest.fn();

jest.mock('@mini/core/market', () => ({
  filterMarketItems: (items: (typeof stock)[], query: string) =>
    items.filter(({ stock: value }) => `${value.symbol} ${value.name}`.includes(query)),
  quoteChangeOf: (quote: (typeof stock)['quote']) => ({
    absolute: quote.price - quote.previousClose,
    ratio: (quote.price - quote.previousClose) / quote.previousClose,
    direction: quote.price >= quote.previousClose ? 'up' : 'down',
  }),
  sortMarketItems: (items: (typeof stock)[]) => items,
  useStocks: jest.fn(),
}));
jest.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));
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
  useWatchlistToggle: () => ({ mutate: jest.fn(), isPending: false }),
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

async function renderScreen() {
  return render(
    <ThemeProvider theme="light" language="en">
      <MarketsScreen />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  refetch.mockReset();
  useWatchlist.mockReturnValue({ data: { items: [] } });
});

it('renders loading rows while the market list is pending', async () => {
  useStocks.mockReturnValue({ data: undefined, isPending: true, isError: false, refetch });
  await renderScreen();
  expect(screen.getByTestId('markets-loading')).toBeOnTheScreen();
  expect(screen.getByTestId('market-skeleton-0')).toBeOnTheScreen();
});

it('renders stocks and exposes the empty search state', async () => {
  useStocks.mockReturnValue({
    data: { items: [stock] },
    isPending: false,
    isError: false,
    refetch,
  });
  await renderScreen();
  expect(screen.getByTestId('market-row-AAPL')).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('markets.search.placeholder'), 'zzzz');
  expect(screen.getByTestId('markets-empty')).toBeOnTheScreen();
});

it('offers retry when the market list fails', async () => {
  useStocks.mockReturnValue({ data: undefined, isPending: false, isError: true, refetch });
  await renderScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'common.retry' }));
  expect(refetch).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('markets-error')).toBeOnTheScreen();
});
