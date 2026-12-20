import {
  createAuthClient,
  createGuestFirstAuth,
  type AuthState,
  type AuthStorage,
  type GuestFirstAuth,
} from '@mini/core/auth';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';

import { appConfig } from '@/config';

const STORAGE_KEY = 'mini-trade-web-auth';
const HINT_KEY = 'mini-trade-web-signed-in';

/** localStorage can throw (private mode, blocked storage): the session then lives in memory. */
function safely<T>(run: () => T, fallback: T): T {
  try {
    return run();
  } catch {
    return fallback;
  }
}

const storage: AuthStorage = {
  read: async () => localStorage.getItem(STORAGE_KEY),
  write: async (value) => localStorage.setItem(STORAGE_KEY, value),
  clear: async () => localStorage.removeItem(STORAGE_KEY),
};

function createAppAuth(): GuestFirstAuth {
  const apiUrl = appConfig.apiUrl;
  const client = apiUrl
    ? createAuthClient({
        platform: 'web',
        storage,
        post(path, body, credentials) {
          const controller = new AbortController();
          const response = fetch(`${apiUrl}${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials,
            body: JSON.stringify(body),
            signal: controller.signal,
          });
          return { response, cancel: () => controller.abort() };
        },
        after(ms, run) {
          const timer = window.setTimeout(run, ms);
          return () => window.clearTimeout(timer);
        },
      })
    : null;
  return createGuestFirstAuth(client, {
    has: () => safely(() => localStorage.getItem(HINT_KEY) === '1', false),
    set: (signedIn) =>
      safely(() => {
        if (signedIn) localStorage.setItem(HINT_KEY, '1');
        else localStorage.removeItem(HINT_KEY);
      }, undefined),
  });
}

const AuthContext = createContext<GuestFirstAuth | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const auth = useMemo(createAppAuth, []);
  useEffect(() => {
    void auth.restore();
  }, [auth]);
  return <AuthContext value={auth}>{children}</AuthContext>;
}

export function useAuth(): GuestFirstAuth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used below AuthProvider');
  return auth;
}

/** Who is signed in. A guest also while the API cannot be asked. */
export function useAuthState(): AuthState {
  const auth = useAuth();
  return useSyncExternalStore(auth.subscribe, auth.getState, auth.getState);
}
