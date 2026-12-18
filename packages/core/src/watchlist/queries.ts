import type { WatchlistResponse } from '@mini/contracts';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryFunctionContext,
} from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { ApiError } from '../http';
import {
  applyWatchlistToggle,
  type WatchlistClient,
  type WatchlistMutationResponse,
} from './client';

export const WATCHLIST_QUERY_KEY = ['watchlist'] as const;

export function watchlistQueries(client: WatchlistClient) {
  return {
    list: () => ({
      queryKey: WATCHLIST_QUERY_KEY,
      queryFn: ({ signal }: QueryFunctionContext) => client.list(signal),
      staleTime: 60_000,
      retry: (count: number, error: Error) =>
        count < 2 &&
        error instanceof ApiError &&
        (error.kind === 'network' || (error.status ?? 0) >= 500 || error.status === 429),
    }),
  };
}

export const useWatchlist = (client: WatchlistClient) => useQuery(watchlistQueries(client).list());

interface ToggleInput {
  symbol: string;
  enabled: boolean;
}

interface ToggleContext {
  previous: WatchlistResponse | undefined;
}

/** Optimistically changes the list and exposes one undo operation for the toast. */
export function useWatchlistToggle(client: WatchlistClient, now = Date.now) {
  const queryClient = useQueryClient();
  const lastAction = useRef<ToggleInput | null>(null);
  const undoing = useRef(false);
  const mutation = useMutation<WatchlistMutationResponse, Error, ToggleInput, ToggleContext>({
    mutationFn: ({ symbol, enabled }) => client.set(symbol, enabled),
    onMutate: async ({ symbol, enabled }) => {
      await queryClient.cancelQueries({ queryKey: WATCHLIST_QUERY_KEY });
      const previous = queryClient.getQueryData<WatchlistResponse>(WATCHLIST_QUERY_KEY);
      if (previous) {
        queryClient.setQueryData<WatchlistResponse>(WATCHLIST_QUERY_KEY, {
          items: applyWatchlistToggle(previous.items, symbol, enabled, now()),
        });
      }
      if (!undoing.current) lastAction.current = { symbol, enabled };
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(WATCHLIST_QUERY_KEY, context.previous);
      if (!undoing.current) lastAction.current = null;
    },
    onSuccess: (result) => {
      if (result.queued) return;
      queryClient.setQueryData<WatchlistResponse>(WATCHLIST_QUERY_KEY, { items: result.items });
      void queryClient.invalidateQueries({ queryKey: WATCHLIST_QUERY_KEY });
    },
  });

  const undo = useCallback(async () => {
    const action = lastAction.current;
    if (!action) return undefined;
    lastAction.current = null;
    undoing.current = true;
    try {
      return await mutation.mutateAsync({ ...action, enabled: !action.enabled });
    } finally {
      undoing.current = false;
    }
  }, [mutation]);

  return { ...mutation, undo };
}
