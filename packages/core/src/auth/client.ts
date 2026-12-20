import {
  demoSignInRequestSchema,
  googleSignInRequestSchema,
  localAuthRequestSchema,
  refreshRequestSchema,
  sessionResponseSchema,
  type DemoSignInRequest,
  type GoogleSignInRequest,
  type LocalAuthRequest,
  type RefreshRequest,
  type SessionResponse,
  type User,
} from '@mini/contracts';
import { ApiError, requestJson, type HttpResponse } from '../http';

type SignInPath = '/auth/google' | '/auth/local' | '/auth/demo';
type SignInBody = GoogleSignInRequest | LocalAuthRequest | DemoSignInRequest;
export type AuthPath = SignInPath | '/auth/refresh' | '/auth/logout';
export type AuthBody = SignInBody | RefreshRequest;

/** One value that survives a restart: SecureStore on native, `localStorage` on web. */
export interface AuthStorage {
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
  clear(): Promise<void>;
}

/** `unknown` until `restore` or `signIn` gets its first answer. */
export type AuthState =
  { status: 'unknown' | 'guest'; user: null } | { status: 'signed_in'; user: User };

/** `cancel` is called after a time-out: a late answer must not set the cookie any more. */
export interface HttpCall {
  response: Promise<HttpResponse>;
  cancel(): void;
}

export interface AuthOptions {
  platform: 'web' | 'native';
  /** On web it never receives a token, only the fact that a sign-out is unfinished. */
  storage: AuthStorage;
  post(path: AuthPath, body: AuthBody, credentials: 'include' | 'omit'): HttpCall;
  /** Runs something later and returns how to cancel it. */
  after(ms: number, run: () => void): () => void;
  /** Failures that the person does not need to act on. Never contains a token. */
  onProblem?(problem: 'storage' | 'sign_out_pending', error: unknown): void;
}

interface Saved {
  refreshToken?: string | undefined;
  /** The person signed out, but the server may not know yet. */
  signedOut?: boolean | undefined;
}

/** Two attempts must fit into the 30 s in which the API accepts a replaced token (ADR 0010). */
const TIMEOUT = 10_000;

const isOutage = (error: unknown) =>
  error instanceof ApiError &&
  (error.kind === 'network' || (error.status ?? 0) >= 500 || error.status === 429);

function parseSaved(text: string | null): Saved {
  try {
    const value: unknown = JSON.parse(text ?? '{}');
    if (typeof value !== 'object' || value === null) return {};
    const { refreshToken, signedOut } = value as Record<string, unknown>;
    return {
      refreshToken: typeof refreshToken === 'string' ? refreshToken : undefined,
      signedOut: signedOut === true,
    };
  } catch {
    return {};
  }
}

export function createAuthClient({ platform, storage, post, after, onProblem }: AuthOptions) {
  const credentials = platform === 'web' ? 'include' : 'omit';
  const listeners = new Set<() => void>();
  let state: AuthState = { status: 'unknown', user: null };
  let accessToken: string | undefined;
  /** What storage should contain, after it could not be written. */
  let unsaved: Saved | undefined;
  /** Counts decisions of the person. An answer from before the last one no longer counts. */
  let epoch = 0;
  let refreshing: Promise<void> | undefined;
  let tail: Promise<unknown> = Promise.resolve();

  /** One change at a time: cookies and storage must end up as the last one left them. */
  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = tail.then(task);
    tail = result.catch(() => {});
    return result;
  }

  function become(next: AuthState) {
    const same = next.status === state.status && next.user?.id === state.user?.id;
    if (same && JSON.stringify(next) === JSON.stringify(state)) return;
    state = next;
    for (const listener of [...listeners]) listener();
  }

  function becomeGuest() {
    accessToken = undefined;
    become({ status: 'guest', user: null });
  }

  async function load(): Promise<Saved> {
    // Read every time: another tab may have signed in or out.
    return unsaved ?? parseSaved(await storage.read());
  }

  /** The session goes on in memory when storage fails. Only a restart would lose it. */
  async function save(next: Saved) {
    try {
      if (next.signedOut || next.refreshToken) await storage.write(JSON.stringify(next));
      else await storage.clear();
      unsaved = undefined;
    } catch (error) {
      unsaved = next;
      onProblem?.('storage', error);
    }
  }

  /** The time limit includes the body, which can stall after the headers arrived. */
  async function send(path: AuthPath, body: AuthBody): Promise<HttpResponse> {
    const call = post(path, body, credentials);
    let stopTimer = () => {};
    const timeout = new Promise<never>((_, reject) => {
      stopTimer = after(TIMEOUT, () => {
        reject(new ApiError('network'));
        call.cancel();
      });
    });
    const answer = call.response.then(async (response) => {
      const text = await response.text();
      return { status: response.status, text: async () => text };
    });
    try {
      return await Promise.race([answer, timeout]);
    } catch {
      throw new ApiError('network');
    } finally {
      stopTimer();
    }
  }

  async function exchange(
    path: SignInPath | '/auth/refresh',
    body: AuthBody,
  ): Promise<SessionResponse> {
    const result = await requestJson(() => send(path, body), sessionResponseSchema);
    if (result.platform !== platform) throw new ApiError('invalid_response');
    return result;
  }

  async function adopt(result: SessionResponse, started: number) {
    // Kept even when it is too late to use it: the sign-out that came first has to end it.
    const { refreshToken } = result;
    await save(started === epoch ? { refreshToken } : { refreshToken, signedOut: true });
    if (started !== epoch) throw new ApiError('signed_out');
    accessToken = result.accessToken;
    become({ status: 'signed_in', user: result.user });
  }

  const refreshBody = ({ refreshToken }: Saved): RefreshRequest | null => {
    if (platform === 'web') return { platform };
    return refreshToken ? refreshRequestSchema.parse({ platform, refreshToken }) : null;
  };

  /** Tells the server about an earlier sign-out. Throws while that is not possible. */
  async function finishSignOut() {
    const body = refreshBody(await load());
    if (body) {
      const { status } = await send('/auth/logout', body);
      // Any other answer is final too: asking again would not change it.
      if (status >= 500 || status === 429) throw new ApiError('http', status);
    }
    await save({});
  }

  function refresh(): Promise<void> {
    if (refreshing) return refreshing;
    const started = epoch;
    const run = enqueue(async () => {
      if (started !== epoch) throw new ApiError('signed_out');
      const current = await load();
      if (current.signedOut) {
        becomeGuest();
        return finishSignOut().catch((error: unknown) => onProblem?.('sign_out_pending', error));
      }
      const body = refreshBody(current);
      if (!body) return becomeGuest();
      try {
        const result = await exchange('/auth/refresh', body).catch((error: unknown) => {
          // The answer may have been lost after the API replaced the token.
          if (!isOutage(error) || started !== epoch) throw error;
          return exchange('/auth/refresh', body);
        });
        // Another tab may have signed out since, without reaching the server.
        const { signedOut } = await load().catch((): Saved => ({}));
        if (signedOut) {
          becomeGuest();
          throw new ApiError('signed_out');
        }
        await adopt(result, started);
      } catch (error) {
        if (started !== epoch) throw new ApiError('signed_out');
        if (!(error instanceof ApiError && error.status === 401)) throw error;
        becomeGuest();
        await save({});
      }
    }).finally(() => {
      if (refreshing === run) refreshing = undefined;
    });
    refreshing = run;
    return run;
  }

  async function signInWith(path: SignInPath, body: SignInBody): Promise<void> {
    const started = epoch;
    return enqueue(async () => {
      if (started !== epoch) throw new ApiError('signed_out');
      try {
        // Last chance: the new session replaces what is needed to end the old one. Without an
        // answer, the old one ends by itself when its refresh token expires.
        if ((await load()).signedOut) await finishSignOut();
      } catch (error) {
        const unreachable = error instanceof ApiError;
        onProblem?.(unreachable ? 'sign_out_pending' : 'storage', error);
      }
      await adopt(await exchange(path, body), started);
    });
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    /**
     * Call at launch and when the app returns to the foreground. Fails without an answer from the
     * server; the state then stays as it was.
     */
    async restore(): Promise<AuthState> {
      await refresh().catch((error: unknown) => {
        // The person signed out meanwhile. That is an answer, not a failure.
        if (!(error instanceof ApiError && error.kind === 'signed_out')) throw error;
      });
      return state;
    },

    /** Nothing changes unless this works. A sign-out that comes later wins. */
    async signIn(idToken: string): Promise<void> {
      const body = googleSignInRequestSchema.parse({ platform, idToken });
      return signInWith('/auth/google', body);
    },

    /** The password is needed when the API sets one, as on a demo deployment. */
    async signInLocal(password?: string): Promise<void> {
      const body = localAuthRequestSchema.parse({ platform, ...(password ? { password } : {}) });
      return signInWith('/auth/local', body);
    },

    /** The shared reviewer account of a demo deployment. A wrong email or password is a 401. */
    async signInDemo(email: string, password: string): Promise<void> {
      const body = demoSignInRequestSchema.parse({ platform, email, password });
      return signInWith('/auth/demo', body);
    },

    /**
     * Takes effect on this device at once and never fails. The server is told now, or by the next
     * `restore` or `signIn`, also after a restart.
     */
    signOut(): Promise<void> {
      epoch++;
      refreshing = undefined;
      becomeGuest();
      return enqueue(async () => {
        try {
          // Without the token the server cannot be told, but the sign-out must hold here.
          const before = await load().catch((error: unknown): Saved => {
            onProblem?.('storage', error);
            return {};
          });
          await save({ ...before, signedOut: true });
          await finishSignOut();
        } catch (error) {
          onProblem?.('sign_out_pending', error);
        }
      });
    },

    /**
     * Sends a request with the access token, and once more after a 401 with a new one. `request`
     * must therefore be safe to repeat. Returns the answer, whatever its status.
     */
    async authorized<T extends { status: number }>(
      request: (accessToken: string) => Promise<T>,
    ): Promise<T> {
      if (state.status === 'unknown') await refresh();
      const started = epoch;
      const token = accessToken;
      const owner = state.user?.id;
      if (!token || !owner) throw new ApiError('signed_out');

      const response = await request(token);
      if (response.status !== 401) return response;

      if (started === epoch && accessToken === token) await refresh();
      if (started !== epoch || !accessToken) throw new ApiError('signed_out');
      if (state.user?.id !== owner) throw new ApiError('account_changed');
      return request(accessToken);
    },
  };
}
export type AuthClient = ReturnType<typeof createAuthClient>;
