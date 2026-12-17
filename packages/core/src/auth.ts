import {
  googleSignInRequestSchema,
  refreshRequestSchema,
  sessionResponseSchema,
  type GoogleSignInRequest,
  type RefreshRequest,
  type SessionResponse,
} from '@mini/contracts';
import { HttpError, requestJson, type HttpResponse } from './http';

export { HttpError };

export interface RefreshStorage {
  read(): Promise<string | null>;
  write(token: string): Promise<void>;
  clear(): Promise<void>;
}

type Platform = { platform: 'web' } | { platform: 'native'; storage: RefreshStorage };

type Options = Platform & {
  post(
    path: '/auth/google' | '/auth/refresh' | '/auth/logout',
    body: GoogleSignInRequest | RefreshRequest,
    credentials: 'include' | 'omit',
  ): Promise<HttpResponse>;
};

export type Session = Omit<SessionResponse, 'refreshToken'>;

export function createAuthClient(options: Options) {
  const { platform, post } = options;
  const credentials = platform === 'web' ? 'include' : 'omit';
  let session: Session | null = null;
  let generation = 0;
  let signedOut = false;
  let pending: Promise<Session> | undefined;
  let tail = Promise.resolve();

  // Order cookie changes and native writes, including logout during rotation.
  function enqueue<T>(task: () => Promise<T>) {
    const result = tail.then(task);
    tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  function invalidate() {
    generation++;
    session = null;
    signedOut = true;
    pending = undefined;
  }

  async function tokenBody() {
    if (options.platform === 'web') return refreshRequestSchema.parse({ platform });
    const refreshToken = await options.storage.read();
    return refreshToken === null ? null : refreshRequestSchema.parse({ platform, refreshToken });
  }

  async function exchange(
    path: '/auth/google' | '/auth/refresh',
    body: GoogleSignInRequest | RefreshRequest,
    version: number,
  ) {
    const result = await requestJson(() => post(path, body, credentials), sessionResponseSchema);
    if (result.platform !== platform || result.accessTokenExpiresAt <= Date.now())
      throw new HttpError('invalid_response');
    const { refreshToken, ...access } = result;
    if (options.platform === 'native' && refreshToken !== undefined)
      await options.storage.write(refreshToken);
    if (version !== generation) throw new Error('Session changed');
    signedOut = false;
    session = access;
    return access;
  }

  function refresh(): Promise<Session> {
    if (signedOut) return Promise.reject(new Error('Signed out'));
    if (pending) return pending;
    const version = generation;
    pending = enqueue(async () => {
      try {
        const body = await tokenBody();
        if (!body) throw new HttpError('http', 401);
        return await exchange('/auth/refresh', body, version);
      } catch (error) {
        if (error instanceof HttpError && error.status === 401 && version === generation) {
          invalidate();
          if (options.platform === 'native') await options.storage.clear();
        }
        throw error;
      } finally {
        if (generation === version) pending = undefined;
      }
    });
    return pending;
  }

  return {
    current: () => session,
    async signIn(idToken: string) {
      const body = googleSignInRequestSchema.parse({ platform, idToken });
      invalidate();
      const version = generation;
      return enqueue(() => exchange('/auth/google', body, version));
    },
    refresh,
    logout() {
      invalidate();
      return enqueue(async () => {
        try {
          const body = await tokenBody();
          if (body) {
            const response = await post('/auth/logout', body, credentials).catch(() => {
              throw new HttpError('network');
            });
            if (response.status !== 204) throw new HttpError('http', response.status);
          }
        } finally {
          if (options.platform === 'native') await options.storage.clear();
        }
      });
    },
    async authorized<T extends { status: number }>(send: (token: string) => Promise<T>) {
      const version = generation;
      const initial =
        session && session.accessTokenExpiresAt > Date.now() ? session : await refresh();
      if (generation !== version) throw new Error('Session changed');
      const response = await send(initial.accessToken);
      if (response.status !== 401 || generation !== version) return response;
      const next = session && session !== initial ? session : await refresh();
      if (generation !== version || next.user.id !== initial.user.id) return response;
      return send(next.accessToken);
    },
  };
}
