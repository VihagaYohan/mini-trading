import {
  createAuthClient,
  createGuestFirstAuth,
  type AuthState,
  type AuthStorage,
  type GuestFirstAuth,
} from '@mini/core/auth';
import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';

import { appConfig } from '@/config';

/** The refresh token lives in the keychain (iOS) or the keystore (Android), never in AsyncStorage. */
const SESSION_KEY = 'auth.session';
/** "This device had a session": a guest then never waits for the API at launch. */
const HINT_KEY = 'auth.signed-in';

/** SecureStore can throw (locked keychain, missing keystore): the session then lives in memory. */
function safely<T>(run: () => T, fallback: T): T {
  try {
    return run();
  } catch {
    return fallback;
  }
}

const storage: AuthStorage = {
  read: () => SecureStore.getItemAsync(SESSION_KEY),
  write: (value) => SecureStore.setItemAsync(SESSION_KEY, value),
  clear: () => SecureStore.deleteItemAsync(SESSION_KEY),
};

export function createNativeAuth(apiUrl: string | undefined = appConfig.apiUrl): GuestFirstAuth {
  const client = apiUrl
    ? createAuthClient({
        platform: 'native',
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
          const timer = setTimeout(run, ms);
          return () => clearTimeout(timer);
        },
      })
    : null;
  // Read once: `has` runs on every session read while the status is unknown.
  let signedInBefore = safely(() => SecureStore.getItem(HINT_KEY) === '1', false);
  return createGuestFirstAuth(client, {
    has: () => signedInBefore,
    set(signedIn) {
      if (signedIn === signedInBefore) return;
      signedInBefore = signedIn;
      safely(() => SecureStore.setItem(HINT_KEY, signedIn ? '1' : '0'), undefined);
    },
  });
}

const AuthContext = createContext<GuestFirstAuth | null>(null);

/** Restores the session at launch and each time the app comes back to the foreground. */
export function SessionProvider({ children }: PropsWithChildren) {
  const auth = useMemo(() => createNativeAuth(), []);
  useEffect(() => {
    void auth.restore();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void auth.restore();
    });
    return () => subscription.remove();
  }, [auth]);
  return <AuthContext value={auth}>{children}</AuthContext>;
}

export function useAuth(): GuestFirstAuth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used below SessionProvider');
  return auth;
}

/** Who is signed in. A guest also while the API cannot be asked. */
export function useSession(): AuthState {
  const auth = useAuth();
  return useSyncExternalStore(auth.subscribe, auth.getState, auth.getState);
}
