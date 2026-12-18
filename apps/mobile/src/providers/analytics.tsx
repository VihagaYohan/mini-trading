import {
  createMemoryFlags,
  createPostHogFlags,
  FeatureFlagsContext,
  type FeatureFlags,
} from '@mini/core/flags';
import { PostHogProvider, usePostHog, type PostHog } from 'posthog-react-native';
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';

import { appConfig } from '@/config';

export interface AnalyticsClient {
  track(event: string, properties?: Parameters<PostHog['capture']>[1]): void;
}

const AnalyticsContext = createContext<AnalyticsClient>({ track: () => {} });

function MemoryAnalyticsProvider({ children }: PropsWithChildren) {
  const flags = useMemo(() => createMemoryFlags({ 'cms-home': appConfig.cmsHome }), []);
  return (
    <AnalyticsContext.Provider value={{ track: () => {} }}>
      <FeatureFlagsContext.Provider value={flags}>{children}</FeatureFlagsContext.Provider>
    </AnalyticsContext.Provider>
  );
}

function PostHogBridge({ children }: PropsWithChildren) {
  const posthog = usePostHog();
  const flags = useMemo<FeatureFlags>(
    () =>
      createPostHogFlags({
        isFeatureEnabled: (key, options) => posthog.isFeatureEnabled(key) ?? options.defaultValue,
        onFeatureFlags: (callback) => posthog.onFeatureFlags(callback),
      }),
    [posthog],
  );
  const analytics = useMemo<AnalyticsClient>(
    () => ({ track: (event, properties) => void posthog.capture(event, properties) }),
    [posthog],
  );

  return (
    <AnalyticsContext.Provider value={analytics}>
      <FeatureFlagsContext.Provider value={flags}>{children}</FeatureFlagsContext.Provider>
    </AnalyticsContext.Provider>
  );
}

export function AnalyticsProvider({ children }: PropsWithChildren) {
  if (!appConfig.posthogApiKey)
    return <MemoryAnalyticsProvider>{children}</MemoryAnalyticsProvider>;

  return (
    <PostHogProvider
      projectToken={appConfig.posthogApiKey}
      options={{ host: appConfig.posthogHost }}
    >
      <PostHogBridge>{children}</PostHogBridge>
    </PostHogProvider>
  );
}

export const useAnalytics = () => useContext(AnalyticsContext);
