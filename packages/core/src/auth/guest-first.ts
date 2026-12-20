import { ApiError } from '../http';
import type { AuthClient, AuthState } from './client';

const GUEST: AuthState = { status: 'guest', user: null };

/** Remembers that this browser or device had a session, so a guest never waits for the API at launch. */
export interface SessionHint {
  has(): boolean;
  set(signedIn: boolean): void;
}

/**
 * The session as the apps show it. Guests stay guests without asking the API, and a session
 * that cannot be restored (API asleep or without accounts) reads as a guest instead of `unknown`,
 * so the local watchlist keeps working.
 */
export function createGuestFirstAuth(client: AuthClient | null, hint: SessionHint) {
  let unreachable = false;
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of [...listeners]) listener();
  };

  function getState(): AuthState {
    if (!client) return GUEST;
    const state = client.getState();
    if (state.status === 'unknown' && (unreachable || !hint.has())) return GUEST;
    return state;
  }

  client?.subscribe(() => {
    const { status } = client.getState();
    if (status === 'signed_in') {
      unreachable = false;
      hint.set(true);
    } else if (status === 'guest') hint.set(false);
    emit();
  });

  return {
    /** False when the build has no API address, as in the e2e tests. */
    available: client !== null,
    getState,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async restore(): Promise<AuthState> {
      if (!client || !hint.has()) return getState();
      try {
        await client.restore();
      } catch {
        unreachable = true;
        emit();
      }
      return getState();
    },
    authorized<T extends { status: number }>(request: (token: string) => Promise<T>) {
      if (!client) return Promise.reject(new ApiError('signed_out'));
      return client.authorized(request);
    },
    signInDemo(email: string, password: string) {
      if (!client) return Promise.reject(new ApiError('network'));
      return client.signInDemo(email, password);
    },
    signOut() {
      return client ? client.signOut() : Promise.resolve();
    },
  };
}
export type GuestFirstAuth = ReturnType<typeof createGuestFirstAuth>;
