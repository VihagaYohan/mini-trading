import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { PAGE_SCHEMA_VERSION } from '@mini/contracts';
import { PAGE_CACHE_MAX_AGE } from '@mini/core/page-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, onlineManager, QueryClient, useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';

export const queryClient = new QueryClient();
// Restored pages must outlive the default 5 minutes without an observer, or a page not opened
// soon after launch would drop out of the next save and lose its offline copy.
queryClient.setQueryDefaults(['page'], { gcTime: PAGE_CACHE_MAX_AGE });

// TanStack knows the network and the app state only on the web. Native tells it here: queries
// pause offline and refetch on reconnect, and stale pages refresh when the app comes back.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
);
function useAppStateFocus() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (status) =>
      focusManager.setFocused(status === 'active'),
    );
    return () => subscription.remove();
  }, []);
}

/** Only CMS pages are kept between launches: market data is live and would be wrong by then. */
export const persistOptions = {
  persister: createAsyncStoragePersister({ storage: AsyncStorage, key: 'mini.query-cache' }),
  maxAge: PAGE_CACHE_MAX_AGE,
  // A new page schema makes the saved pages unreadable: drop them instead of failing on them.
  buster: String(PAGE_SCHEMA_VERSION),
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) =>
      query.queryKey[0] === 'page' && query.state.status === 'success',
  },
};

export function QueryProvider({ children }: PropsWithChildren) {
  useAppStateFocus();
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      {children}
    </PersistQueryClientProvider>
  );
}

/** True while the saved pages are read back at launch: show the skeleton, not an error. */
export const useRestoringCache = useIsRestoring;

/** Whether the device has a network, as NetInfo last said. */
export function useOnline() {
  const [online, setOnline] = useState(onlineManager.isOnline());
  useEffect(() => onlineManager.subscribe(setOnline), []);
  return online;
}
