import type { GuestFirstAuth } from '@mini/core/auth';
import {
  createWatchlistClient,
  useWatchlist,
  useWatchlistToggle,
  WATCHLIST_QUERY_KEY,
  type WatchlistClient,
} from '@mini/core/watchlist';
import { useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useMemo, type PropsWithChildren } from 'react';

import { appConfig } from '@/config';
import { useAuth } from './session';

const GUEST_KEY = 'watchlist.guest';
const WatchlistContext = createContext<WatchlistClient | null>(null);

/** Guests keep their stars on this device; a signed-in person's list lives on the API. */
export function createNativeWatchlistClient(
  auth: GuestFirstAuth,
  apiUrl: string | undefined = appConfig.apiUrl,
) {
  return createWatchlistClient({
    auth,
    storage: {
      read: () => SecureStore.getItemAsync(GUEST_KEY),
      write: (value) => SecureStore.setItemAsync(GUEST_KEY, value),
      clear: () => SecureStore.deleteItemAsync(GUEST_KEY),
    },
    async request({ method, path, token, body, signal }) {
      const response = await fetch(`${apiUrl ?? ''}${path}`, {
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
  const client = useMemo(() => createNativeWatchlistClient(auth), [auth]);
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
