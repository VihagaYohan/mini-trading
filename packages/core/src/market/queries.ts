import type { Range, HistoryRequest } from '@mini/contracts';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { type MarketClient, MarketError } from './client';

const MINUTE = 60_000;
/** Live quotes come from the socket. This only keeps sparklines and names from being refetched. */
const STALE_QUOTES = MINUTE;
/** A fraction of one candle, so that an open chart never lags visibly behind the live price. */
const STALE_CANDLES: Record<Range, number> = {
  '1D': MINUTE,
  '1W': 10 * MINUTE,
  '1M': 30 * MINUTE,
  '1Y': 60 * MINUTE,
  '5Y': 60 * MINUTE,
};

function retry(count: number, error: Error) {
  return (
    count < 2 &&
    error instanceof MarketError &&
    (error.kind === 'network' || (error.status ?? 0) >= 500 || error.status === 429)
  );
}

export function marketQueries(client: MarketClient) {
  return {
    list: () =>
      queryOptions({
        queryKey: ['market', 'list'],
        queryFn: ({ signal }) => client.list(signal),
        staleTime: STALE_QUOTES,
        retry,
      }),
    detail: (symbol: string) =>
      queryOptions({
        queryKey: ['market', 'detail', symbol],
        queryFn: ({ signal }) => client.detail(symbol, signal),
        staleTime: STALE_QUOTES,
        retry,
      }),
    history: ({ symbol, range }: HistoryRequest) =>
      queryOptions({
        queryKey: ['market', 'history', symbol, range],
        queryFn: ({ signal }) => client.history({ symbol, range }, signal),
        staleTime: STALE_CANDLES[range],
        refetchInterval: STALE_CANDLES[range],
        retry,
      }),
  };
}
export const useStocks = (client: MarketClient) => useQuery(marketQueries(client).list());
export const useStock = (client: MarketClient, symbol: string) =>
  useQuery(marketQueries(client).detail(symbol));
export const useHistory = (client: MarketClient, input: HistoryRequest) =>
  useQuery(marketQueries(client).history(input));
