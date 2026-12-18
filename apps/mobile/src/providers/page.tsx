import { ApiError } from '@mini/core/auth';
import { createPageClient, type PageClient } from '@mini/core/page-client';
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';

import { appConfig } from '@/config';

const PageContext = createContext<PageClient | null>(null);

function createMobilePageClient(): PageClient {
  const baseUrl = appConfig.apiUrl?.replace(/\/$/, '');
  return createPageClient(async (path, signal) => {
    if (!baseUrl) throw new ApiError('network');
    const response = await fetch(`${baseUrl}${path}`, {
      signal: signal as AbortSignal | undefined,
    });
    return { status: response.status, text: () => response.text() };
  });
}

export function PageProvider({ children }: PropsWithChildren) {
  const client = useMemo(createMobilePageClient, []);
  return <PageContext.Provider value={client}>{children}</PageContext.Provider>;
}

export function usePageClient() {
  const client = useContext(PageContext);
  if (!client) throw new Error('usePageClient must be used below PageProvider');
  return client;
}
