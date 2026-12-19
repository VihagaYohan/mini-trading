import { PAGE_SCHEMA_VERSION } from '@mini/contracts';
import { PAGE_CACHE_MAX_AGE } from '@mini/core/page-client';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { onlineManager, QueryClient, useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useEffect, useState, type PropsWithChildren } from 'react';

export const queryClient = new QueryClient();
// Restored pages must outlive the default 5 minutes without an observer, or a page not opened
// soon after load would drop out of the next save and lose its offline copy.
queryClient.setQueryDefaults(['page'], { gcTime: PAGE_CACHE_MAX_AGE });

/** Blocked storage (sandboxed frames, strict privacy settings) means no saved pages, not no app. */
function localStorageOrNothing() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Only CMS pages are kept between visits: market data is live and would be wrong by then. */
export const persistOptions = {
  persister: createSyncStoragePersister({
    storage: localStorageOrNothing(),
    key: 'mini.query-cache',
  }),
  maxAge: PAGE_CACHE_MAX_AGE,
  // A new page schema makes the saved pages unreadable: drop them instead of failing on them.
  buster: String(PAGE_SCHEMA_VERSION),
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) =>
      query.queryKey[0] === 'page' && query.state.status === 'success',
  },
};

/** TanStack follows the browser's online and focus events itself; this only adds the cache. */
export function QueryProvider({ children }: PropsWithChildren) {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      {children}
    </PersistQueryClientProvider>
  );
}

/** True while the saved pages are read back: show the skeleton, not an error. */
export const useRestoringCache = useIsRestoring;

export function useOnline() {
  const [online, setOnline] = useState(onlineManager.isOnline());
  useEffect(() => onlineManager.subscribe(setOnline), []);
  return online;
}
