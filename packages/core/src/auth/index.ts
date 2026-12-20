import { useSyncExternalStore } from 'react';
import type { AuthClient, AuthState } from './client';

export { ApiError, type ApiErrorKind } from '../http';
export * from './client';
export * from './guest-first';

/** Who is signed in. Renders again when that changes, also when a request ended the session. */
export const useSession = (auth: AuthClient): AuthState =>
  useSyncExternalStore(auth.subscribe, auth.getState, auth.getState);
