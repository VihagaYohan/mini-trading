import type { AuthState } from '@mini/core/auth';
import { createContext, useContext, type PropsWithChildren } from 'react';

const guestSession: AuthState = { status: 'guest', user: null };
const SessionContext = createContext<AuthState>(guestSession);

/** PR4 owns the provider boundary; API-backed restoration is added with sign-in. */
export function SessionProvider({ children }: PropsWithChildren) {
  return <SessionContext value={guestSession}>{children}</SessionContext>;
}

export const useSession = () => useContext(SessionContext);
