import { ApiError, type AuthState } from '@mini/core/auth';
import {
  createWatchlistClient,
  useWatchlist,
  useWatchlistToggle,
  type WatchlistClient,
} from '@mini/core/watchlist';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';

const WatchlistContext = createContext<WatchlistClient | null>(null);
const guest: AuthState = { status: 'guest', user: null };

/** PR7 exposes durable guest stars; the authenticated adapter is added with the sign-in flow. */
function createGuestWatchlistClient() {
  const auth = {
    getState: () => guest,
    restore: async () => guest,
    subscribe: (listener: () => void) => {
      void listener;
      return () => undefined;
    },
    authorized: async <T extends { status: number }>(request: (token: string) => Promise<T>) => {
      void request;
      throw new ApiError('signed_out');
    },
  };
  return createWatchlistClient({
    auth,
    storage: {
      read: () => SecureStore.getItemAsync('watchlist.guest'),
      write: (value) => SecureStore.setItemAsync('watchlist.guest', value),
      clear: () => SecureStore.deleteItemAsync('watchlist.guest'),
    },
    request: async () => ({ status: 401, text: async () => '' }),
  });
}

export function WatchlistProvider({ children }: PropsWithChildren) {
  const client = useMemo(createGuestWatchlistClient, []);
  return <WatchlistContext value={client}>{children}</WatchlistContext>;
}

export function useWatchlistClient() {
  const client = useContext(WatchlistContext);
  if (!client) throw new Error('useWatchlistClient must be used below WatchlistProvider');
  return client;
}

export { useWatchlist, useWatchlistToggle };
