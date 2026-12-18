import { createMemoryFlags, FeatureFlagsContext } from '@mini/core/flags';
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';

export interface AnalyticsClient {
  track(event: string, properties?: Record<string, unknown>): void;
}

const AnalyticsContext = createContext<AnalyticsClient>({ track: () => {} });

export function AnalyticsProvider({ children }: PropsWithChildren) {
  const flags = useMemo(() => createMemoryFlags(), []);
  const analytics = useMemo<AnalyticsClient>(
    () => ({
      track: (event, properties) => {
        if (import.meta.env.DEV) console.debug(`[analytics] ${event}`, properties);
      },
    }),
    [],
  );
  return (
    <AnalyticsContext value={analytics}>
      <FeatureFlagsContext value={flags}>{children}</FeatureFlagsContext>
    </AnalyticsContext>
  );
}

export const useAnalytics = () => useContext(AnalyticsContext);
