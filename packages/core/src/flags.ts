import { createContext, useContext, useSyncExternalStore } from 'react';

/** Every flag of the apps, with the value that is right when nothing else is known. */
export const FLAG_DEFAULTS = {
  'arabic-language': true,
  'chart-scrubbing': false,
  'cms-home': false,
  'cms-live-reload': false,
  'price-alerts': false,
} as const satisfies Record<string, boolean>;
export type FlagKey = keyof typeof FLAG_DEFAULTS;

export interface FeatureFlags {
  /** `fallback` is the answer while the flag is not loaded. */
  read(key: string, fallback: boolean): boolean | undefined;
  /** Calls `listener` when values may have changed. Returns how to stop. */
  subscribe(listener: () => void): () => void;
}

export const FeatureFlagsContext = createContext<FeatureFlags | null>(null);

/** For keys that come from the CMS. An unknown flag is off. */
export function isFlagOn(flags: FeatureFlags | null, key: string): boolean {
  const fallback = Object.hasOwn(FLAG_DEFAULTS, key) && FLAG_DEFAULTS[key as FlagKey];
  try {
    return flags?.read(key, fallback) ?? fallback;
  } catch {
    return fallback;
  }
}

const never = () => () => {};

/** Flags only change what people see. The API checks permissions itself. */
export function useFlag(key: FlagKey): boolean {
  const flags = useContext(FeatureFlagsContext);
  return useSyncExternalStore(
    flags?.subscribe ?? never,
    () => isFlagOn(flags, key),
    () => FLAG_DEFAULTS[key],
  );
}

/** The part of `posthog-js` and `posthog-react-native` that flags need. */
export interface PostHogClient {
  isFeatureEnabled(key: string, options: { defaultValue: boolean }): boolean | undefined;
  onFeatureFlags(callback: () => void): () => void;
}

/** The mobile SDK answers `false` before flags are loaded, unless it gets a default. */
export const createPostHogFlags = (client: PostHogClient): FeatureFlags => ({
  read: (key, defaultValue) => client.isFeatureEnabled(key, { defaultValue }),
  subscribe: (listener) => client.onFeatureFlags(() => listener()),
});

/** Flags without a server: for tests, and for running the apps without PostHog. */
export function createMemoryFlags(initial: Partial<Record<FlagKey, boolean>> = {}) {
  const values = new Map<string, boolean>(Object.entries(initial));
  const listeners = new Set<() => void>();
  return {
    read: (key: string) => values.get(key),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    set(key: FlagKey, value: boolean) {
      values.set(key, value);
      for (const listener of [...listeners]) listener();
    },
  } satisfies FeatureFlags & { set(key: FlagKey, value: boolean): void };
}
