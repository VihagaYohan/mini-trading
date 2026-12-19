import { ApiError } from '@mini/core/auth';
import { createPageClient, type PageClient } from '@mini/core/page-client';
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';

import { appConfig } from '@/config';

const PageContext = createContext<PageClient | null>(null);

function createWebPageClient(): PageClient {
  const baseUrl = appConfig.apiUrl?.replace(/\/$/, '');
  return createPageClient(
    async (path, { signal, headers }) => {
      if (!baseUrl) throw new ApiError('network');
      const response = await fetch(`${baseUrl}${path}`, {
        signal: signal as AbortSignal | undefined,
        headers,
      });
      return { status: response.status, text: () => response.text() };
    },
    {
      abortController: () => new AbortController(),
      after: (ms, run) => {
        const timer = window.setTimeout(run, ms);
        return () => window.clearTimeout(timer);
      },
    },
  );
}

export function PageProvider({ children }: PropsWithChildren) {
  const client = useMemo(createWebPageClient, []);
  return <PageContext value={client}>{children}</PageContext>;
}

export function usePageClient() {
  const client = useContext(PageContext);
  if (!client) throw new Error('usePageClient must be used below PageProvider');
  return client;
}
