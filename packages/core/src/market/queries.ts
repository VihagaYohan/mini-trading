import type { HistoryRequest } from '@mini/contracts';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { type MarketClient, MarketError } from './client';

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
        retry,
      }),
    detail: (symbol: string) =>
      queryOptions({
        queryKey: ['market', 'detail', symbol],
        queryFn: ({ signal }) => client.detail(symbol, signal),
        retry,
      }),
    history: ({ symbol, range }: HistoryRequest) =>
      queryOptions({
        queryKey: ['market', 'history', symbol, range],
        queryFn: ({ signal }) => client.history({ symbol, range }, signal),
        retry,
      }),
  };
}
export const useStocks = (client: MarketClient) => useQuery(marketQueries(client).list());
export const useStock = (client: MarketClient, symbol: string) =>
  useQuery(marketQueries(client).detail(symbol));
export const useHistory = (client: MarketClient, input: HistoryRequest) =>
  useQuery(marketQueries(client).history(input));
