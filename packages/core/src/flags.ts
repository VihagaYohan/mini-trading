import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';

export interface FeatureFlags {
  read(key: string): boolean | undefined;
  subscribe(listener: () => void): () => void;
}

export const FeatureFlagsContext = createContext<FeatureFlags | null>(null);

export function readFlag(flags: FeatureFlags | null, key: string): boolean {
  try {
    const value = flags?.read(key);
    if (typeof value === 'boolean') return value;
  } catch {
    // An unavailable provider is equivalent to a missing decision.
  }
  return key === 'arabic-language';
}

export function useFlag(key: string): boolean {
  const flags = useContext(FeatureFlagsContext);
  const subscribe = useCallback(
    (notify: () => void) => {
      try {
        if (flags) return flags.subscribe(notify);
      } catch {
        // Keep rendering when the SDK has not initialized.
      }
      return () => undefined;
    },
    [flags],
  );
  return useSyncExternalStore(
    subscribe,
    () => readFlag(flags, key),
    () => readFlag(null, key),
  );
}
