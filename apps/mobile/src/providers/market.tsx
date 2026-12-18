import { ApiError } from '@mini/core/auth';
import { createMarketClient, type MarketClient } from '@mini/core/market';
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';

import { appConfig } from '@/config';

const MarketContext = createContext<MarketClient | null>(null);

function createMobileMarketClient(): MarketClient {
  const baseUrl = appConfig.apiUrl?.replace(/\/$/, '');
  return createMarketClient(async (path, signal) => {
    if (!baseUrl) throw new ApiError('network');
    const response = await fetch(`${baseUrl}${path}`, {
      signal: signal as AbortSignal | undefined,
    });
    return { status: response.status, text: () => response.text() };
  });
}

export function MarketProvider({ children }: PropsWithChildren) {
  const client = useMemo(createMobileMarketClient, []);
  return <MarketContext value={client}>{children}</MarketContext>;
}

export function useMarketClient() {
  const client = useContext(MarketContext);
  if (!client) throw new Error('useMarketClient must be used below MarketProvider');
  return client;
}
