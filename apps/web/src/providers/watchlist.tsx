import type { GuestFirstAuth } from '@mini/core/auth';
import {
  createWatchlistClient,
  useWatchlist,
  useWatchlistToggle,
  WATCHLIST_QUERY_KEY,
  type WatchlistClient,
} from '@mini/core/watchlist';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, type PropsWithChildren } from 'react';

import { appConfig } from '@/config';
import { useAuth } from './auth';

const GUEST_KEY = 'watchlist.guest';
const WatchlistContext = createContext<WatchlistClient | null>(null);

/** Guests keep their stars in this browser; a signed-in person's list lives on the API. */
function createWebWatchlistClient(auth: GuestFirstAuth) {
  return createWatchlistClient({
    auth,
    storage: {
      read: async () => localStorage.getItem(GUEST_KEY),
      write: async (value) => localStorage.setItem(GUEST_KEY, value),
      clear: async () => localStorage.removeItem(GUEST_KEY),
    },
    async request({ method, path, token, body, signal }) {
      const response = await fetch(`${appConfig.apiUrl ?? ''}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        ...(signal ? { signal } : {}),
      });
      return { status: response.status, text: () => response.text() };
    },
  });
}

export function WatchlistProvider({ children }: PropsWithChildren) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const client = useMemo(() => createWebWatchlistClient(auth), [auth]);
  useEffect(() => client.dispose, [client]);
  // Signing in or out shows another list.
  useEffect(() => {
    let user = auth.getState().user?.id;
    return auth.subscribe(() => {
      const next = auth.getState().user?.id;
      if (next === user) return;
      user = next;
      void queryClient.invalidateQueries({ queryKey: WATCHLIST_QUERY_KEY });
    });
  }, [auth, queryClient]);
  return <WatchlistContext value={client}>{children}</WatchlistContext>;
}

export function useWatchlistClient() {
  const client = useContext(WatchlistContext);
  if (!client) throw new Error('useWatchlistClient must be used below WatchlistProvider');
  return client;
}

export { useWatchlist, useWatchlistToggle };
