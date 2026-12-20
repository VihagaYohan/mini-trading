import { ThemeProvider } from '@sarwa/ui';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStocks } from '@mini/core/market';

import { useWatchlist } from '@/providers/watchlist';
import { MarketListScreen } from './MarketListScreen';

const refetch = vi.fn();
const navigate = vi.fn();

vi.mock('@mini/core/market', () => ({
  filterMarketItems: (items: Array<{ stock: { symbol: string; name: string } }>, query: string) =>
    items.filter(({ stock }) =>
      `${stock.symbol} ${stock.name}`.toLowerCase().includes(query.toLowerCase()),
    ),
  quoteChangeOf: (quote: { price: number; previousClose: number }) => ({
    absolute: quote.price - quote.previousClose,
    ratio: (quote.price - quote.previousClose) / quote.previousClose,
    direction: quote.price >= quote.previousClose ? 'up' : 'down',
  }),
  sortMarketItems: (items: unknown[]) => items,
  useStocks: vi.fn(),
}));
vi.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useParams: () => ({}),
  useSearchParams: () => [new URLSearchParams()],
}));
vi.mock('@/providers/analytics', () => ({ useAnalytics: () => ({ track: vi.fn() }) }));
vi.mock('@/providers/i18n', () => ({
  useAppI18n: () => ({
    locale: 'en',
    t: (key: string, values?: Record<string, string>) =>
      values ? `${key} ${Object.values(values).join(' ')}` : key,
  }),
}));
vi.mock('@/providers/auth', () => ({ useAuthState: () => ({ status: 'guest', user: null }) }));
vi.mock('@/providers/market', () => ({ useMarketClient: () => ({}) }));
vi.mock('@/providers/socket', () => ({
  useLiveQuote: () => undefined,
  useQuoteSubscription: vi.fn(),
  useSocketStatus: () => 'connected',
}));
vi.mock('@/providers/watchlist', () => ({
  useWatchlist: vi.fn(),
  useWatchlistClient: () => ({}),
  useWatchlistToggle: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/features/stock-detail', () => ({ StockDetailScreen: () => null }));

const stocksHook = vi.mocked(useStocks);
const watchlistHook = vi.mocked(useWatchlist);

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
      <MarketListScreen mode="markets" />
    </ThemeProvider>,
  );
}

describe('MarketListScreen', () => {
  beforeEach(() => {
    refetch.mockReset();
    navigate.mockReset();
    stocksHook.mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      refetch,
    } as never);
    watchlistHook.mockReturnValue({ data: { items: [] } } as never);
  });

  afterEach(cleanup);

  it('renders skeleton rows while market data is pending', () => {
    renderScreen();
    expect(screen.getByTestId('markets-loading')).toBeTruthy();
    expect(screen.getByTestId('market-skeleton-0')).toBeTruthy();
  });

  it('renders a stock and exposes the empty search state', () => {
    stocksHook.mockReturnValue({
      data: { items: [stock] },
      isPending: false,
      isError: false,
      refetch,
    } as never);
    renderScreen();
    expect(screen.getByTestId('market-row-AAPL')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('markets.search.placeholder'), {
      target: { value: 'zzzz' },
    });
    expect(screen.getByTestId('markets-empty')).toBeTruthy();
  });

  it('offers retry when market loading fails', () => {
    stocksHook.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch,
    } as never);
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'common.retry' }));
    expect(refetch).toHaveBeenCalledOnce();
    expect(screen.getByTestId('markets-error')).toBeTruthy();
  });
});
