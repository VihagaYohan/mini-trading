import type { SessionResponse } from '@mini/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, type AuthOptions, createAuthClient } from '../src/auth';
import { type HttpResponse, requestJson } from '../src/http';

type Post = AuthOptions['post'];
const ALICE = 'ad1a500d-9205-421a-8dd0-10957dce8177';
const BOB = 'b5b1c1de-3f0c-4c39-9a35-6b2f6a0b8f11';

const reply = async (status: number, body: unknown = null) => ({
  status,
  text: async () => JSON.stringify(body),
});

/** An API that issues numbered tokens for whoever is signed in. */
function fakeApi(platform: 'web' | 'native') {
  let count = 0;
  const account = { id: ALICE };
  /** Answers for the next calls, instead of the normal ones. */
  const queue: (() => Promise<HttpResponse>)[] = [];
  const cancel = vi.fn();
  const session = (): SessionResponse => {
    count++;
    const { id } = account;
    const fields = {
      accessToken: `access-${count}`,
      // Long ago: a wrong device clock must not matter.
      accessTokenExpiresAt: 1,
      user: { id, email: 'a@example.org', name: 'A', pictureUrl: null, role: 'user' as const },
    };
    return platform === 'web'
      ? { platform, ...fields }
      : { platform, ...fields, refreshToken: `refresh-${count}` };
  };
  const post = vi.fn<Post>((path) => {
    const normal = () => (path === '/auth/logout' ? reply(204) : reply(200, session()));
    return { response: (queue.shift() ?? normal)(), cancel };
  });
  const paths = () => post.mock.calls.map(([path]) => path.replace('/auth/', ''));
  return { account, session, post, cancel, paths, next: queue };
}

/** Looked up on each call, so that fake timers apply. */
const timers = globalThis as unknown as {
  setTimeout(run: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
};

function setup(platform: 'web' | 'native' = 'native', stored: string | null = null) {
  const api = fakeApi(platform);
  const disk = { value: stored };
  const storage = {
    read: vi.fn(async () => disk.value),
    write: vi.fn(async (value: string) => void (disk.value = value)),
    clear: vi.fn(async () => void (disk.value = null)),
  };
  const onProblem = vi.fn();
  /** A new client on the same device. */
  const launch = () =>
    createAuthClient({
      platform,
      storage,
      post: api.post,
      onProblem,
      after(ms, run) {
        const id = timers.setTimeout(run, ms);
        return () => timers.clearTimeout(id);
      },
    });
  return { api, disk, storage, onProblem, launch, auth: launch() };
}
const saved = (refreshToken: string) => JSON.stringify({ refreshToken });
/** Waits until the request is sent, so that something else can happen before the answer. */
function holdNext(api: ReturnType<typeof fakeApi>) {
  let sent = () => {};
  let answer = () => {};
  const isSent = new Promise<void>((resolve) => (sent = resolve));
  const isAnswered = new Promise<void>((resolve) => (answer = resolve));
  api.next.push(async () => {
    sent();
    await isAnswered;
    return reply(200, api.session());
  });
  return { isSent, answer: () => answer() };
}
const offline = () => Promise.reject(new TypeError('Failed to fetch'));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('session', () => {
  it('starts as a guest without a saved token, and does not ask the server', async () => {
    const { auth, api } = setup();
    expect(auth.getState().status).toBe('unknown');
    expect(await auth.restore()).toEqual({ status: 'guest', user: null });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('keeps the refresh token on native, and only in storage', async () => {
    const { auth, api, disk, launch } = setup();
    await auth.signIn('google-token');
    expect(auth.getState()).toMatchObject({ status: 'signed_in', user: { id: ALICE } });
    expect(JSON.stringify(auth.getState())).not.toMatch(/access|refresh/);
    expect(disk.value).toBe(saved('refresh-1'));

    expect((await launch().restore()).status).toBe('signed_in');
    const body = { platform: 'native', refreshToken: 'refresh-1' };
    expect(api.post).toHaveBeenLastCalledWith('/auth/refresh', body, 'omit');
    expect(disk.value).toBe(saved('refresh-2'));
  });

  it('leaves the token to the cookie on web, and stores nothing', async () => {
    const { auth, api, storage } = setup('web');
    await auth.signIn('google-token');
    await auth.restore();
    expect(api.post).toHaveBeenLastCalledWith('/auth/refresh', { platform: 'web' }, 'include');
    expect(storage.write).not.toHaveBeenCalled();
  });

  it('supports explicit local sign-in through the web session flow', async () => {
    const { auth, api } = setup('web');

    await auth.signInLocal();

    expect(auth.getState()).toMatchObject({ status: 'signed_in', user: { id: ALICE } });
    expect(api.post).toHaveBeenCalledWith('/auth/local', { platform: 'web' }, 'include');
  });

  it('sends the demo password with the local sign-in when there is one', async () => {
    const { auth, api } = setup('web');

    await auth.signInLocal('a demo password of some length');

    expect(api.post).toHaveBeenCalledWith(
      '/auth/local',
      { platform: 'web', password: 'a demo password of some length' },
      'include',
    );
  });

  it('signs in to the demo account with its email and password', async () => {
    const { auth, api } = setup('web');

    await auth.signInDemo(' demo@example.com ', 'MiniTrade-Demo-2026');

    expect(auth.getState()).toMatchObject({ status: 'signed_in', user: { id: ALICE } });
    expect(api.post).toHaveBeenCalledWith(
      '/auth/demo',
      { platform: 'web', email: 'demo@example.com', password: 'MiniTrade-Demo-2026' },
      'include',
    );
  });

  it('stays a guest when the demo sign-in is refused', async () => {
    const { auth, api } = setup('web');
    api.next.push(() => reply(401, { error: { code: 'unauthenticated' } }));

    await expect(auth.signInDemo('demo@example.com', 'wrong')).rejects.toMatchObject({
      status: 401,
    });
    expect(auth.getState().status).toBe('unknown');
  });

  it('becomes a guest after a 401, but not without an answer', async () => {
    const { auth, api, disk } = setup('native', saved('old'));
    api.next.push(offline, offline);
    await expect(auth.restore()).rejects.toMatchObject({ kind: 'network' });
    expect(auth.getState().status).toBe('unknown');
    expect(disk.value).toBe(saved('old'));
    api.next.push(() => reply(401));
    expect((await auth.restore()).status).toBe('guest');
    expect(disk.value).toBeNull();
  });

  it('asks again when the answer got lost, and gives up on a request that hangs', async () => {
    const { auth, api } = setup('native', saved('old'));
    api.next.push(offline);
    expect((await auth.restore()).status).toBe('signed_in');
    const hang = () => new Promise<never>(() => {});
    api.next.push(hang, hang);
    const restored = expect(auth.restore()).rejects.toMatchObject({ kind: 'network' });
    await vi.advanceTimersByTimeAsync(20_000);
    await restored;
    expect(api.cancel).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
    await auth.signIn('google-token');
    expect(auth.getState().status).toBe('signed_in');
  });

  it('does not wait for a body that stalls after the headers', async () => {
    const { auth, api } = setup();
    api.next.push(async () => ({ status: 200, text: () => new Promise<never>(() => {}) }));
    const signIn = expect(auth.signIn('first')).rejects.toMatchObject({ kind: 'network' });
    await vi.advanceTimersByTimeAsync(10_000);
    await signIn;
    expect(api.cancel).toHaveBeenCalledOnce();
    await auth.signIn('second');
    expect(auth.getState().status).toBe('signed_in');
  });

  it('signs in when storage does not work at all', async () => {
    const { auth, storage, onProblem } = setup();
    const broken = () => Promise.reject(new Error('Blocked by the browser'));
    storage.read.mockImplementation(broken);
    storage.write.mockImplementation(broken);
    await auth.signIn('google-token');
    expect(onProblem).toHaveBeenCalledWith('storage', expect.any(Error));
    expect((await auth.restore()).status).toBe('signed_in');
  });

  it('rejects an empty Google token like any other failure', async () => {
    const { auth, api } = setup();
    await expect(auth.signIn('')).rejects.toThrow();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('refuses a session for the other platform', async () => {
    const { auth, api } = setup('web');
    api.next.push(() => reply(200, fakeApi('native').session()));
    await expect(auth.signIn('google-token')).rejects.toMatchObject({ kind: 'invalid_response' });
    expect(auth.getState().status).toBe('unknown');
  });

  it('keeps the old session when signing in with another account fails', async () => {
    const { auth, api, disk } = setup();
    await auth.signIn('alice');
    api.next.push(offline);
    await expect(auth.signIn('bob')).rejects.toMatchObject({ kind: 'network' });
    expect(auth.getState().user?.id).toBe(ALICE);
    expect(disk.value).toBe(saved('refresh-1'));
    expect(await auth.authorized(async () => ({ status: 200 }))).toEqual({ status: 200 });
  });

  it('goes on in memory when storage fails, and reports it', async () => {
    const { auth, api, storage, onProblem } = setup();
    storage.write.mockRejectedValue(new Error('Keychain is locked'));
    await auth.signIn('google-token');
    await auth.restore();
    const body = { platform: 'native', refreshToken: 'refresh-1' };
    expect(api.post).toHaveBeenLastCalledWith('/auth/refresh', body, 'omit');
    expect(auth.getState().status).toBe('signed_in');
    expect(onProblem).toHaveBeenCalledWith('storage', expect.any(Error));
    expect(JSON.stringify(onProblem.mock.calls)).not.toContain('refresh-');
  });

  it('does not take storage that cannot be read for a guest', async () => {
    const { auth, storage } = setup('native', saved('old'));
    storage.read.mockRejectedValueOnce(new Error('Keychain is locked'));
    await expect(auth.restore()).rejects.toThrow('Keychain');
    expect(auth.getState().status).toBe('unknown');
    expect((await auth.restore()).status).toBe('signed_in');
  });

  it.each(['{broken', '[]', 'null', '{"refreshToken":7}'])(
    'ignores damaged storage %s',
    async (text) => {
      expect((await setup('native', text).auth.restore()).status).toBe('guest');
    },
  );

  it('tells listeners once per change', async () => {
    const { auth } = setup();
    const listener = vi.fn();
    const stop = auth.subscribe(listener);
    await auth.signIn('google-token');
    const before = auth.getState();
    await auth.restore();
    expect(auth.getState()).toBe(before);
    expect(listener).toHaveBeenCalledOnce();
    await auth.signOut();
    expect(listener).toHaveBeenCalledTimes(2);
    stop();
    await auth.signIn('google-token');
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('sign-out', () => {
  it('takes effect at once and ends the session on the server', async () => {
    const { auth, api, disk } = setup();
    await auth.signIn('google-token');
    const done = auth.signOut();
    expect(auth.getState().status).toBe('guest');
    await done;
    const body = { platform: 'native', refreshToken: 'refresh-1' };
    expect(api.post).toHaveBeenLastCalledWith('/auth/logout', body, 'omit');
    expect(disk.value).toBeNull();
  });

  it.each(['web', 'native'] as const)(
    'stays signed out on %s after a restart, although the server was not reached',
    async (platform) => {
      const { auth, api, disk, launch, onProblem } = setup(platform);
      await auth.signIn('google-token');
      api.next.push(offline);
      await auth.signOut();
      expect(onProblem).toHaveBeenCalledWith('sign_out_pending', expect.any(Error));

      const restarted = launch();
      api.next.push(offline);
      expect((await restarted.restore()).status).toBe('guest');
      expect(disk.value).toContain('signedOut');
      expect((await restarted.restore()).status).toBe('guest');
      expect(disk.value).toBeNull();
      expect(api.paths()).toEqual(['google', 'logout', 'logout', 'logout']);
    },
  );

  it('finishes an earlier sign-out before the next sign-in', async () => {
    const { auth, api, disk } = setup();
    await auth.signIn('google-token');
    api.next.push(offline);
    await auth.signOut();
    await auth.signIn('google-token');
    expect(api.paths()).toEqual(['google', 'logout', 'logout', 'google']);
    expect(disk.value).toBe(saved('refresh-2'));
  });

  it.each(['restore', 'signIn'] as const)(
    'wins over a %s that is still running',
    async (running) => {
      const { auth, api, disk } = setup('native', saved('old'));
      const request = holdNext(api);
      const result =
        running === 'restore'
          ? expect(auth.restore()).resolves.toMatchObject({ status: 'guest' })
          : expect(auth.signIn('google-token')).rejects.toMatchObject({ kind: 'signed_out' });
      await request.isSent;
      const signOut = auth.signOut();
      request.answer();
      await signOut;
      await result;
      expect(auth.getState().status).toBe('guest');
      expect(disk.value).toBeNull();
      // The session that was just created is ended, not left behind.
      const body = { platform: 'native', refreshToken: 'refresh-1' };
      expect(api.post).toHaveBeenLastCalledWith('/auth/logout', body, 'omit');
    },
  );
});

describe('order of actions', () => {
  it('signs out last, even when a sign-in was still waiting for its turn', async () => {
    const { auth, api, disk } = setup('native', saved('old'));
    const held = holdNext(api);
    api.next.push(offline);
    const results = [auth.restore(), auth.signIn('google-token')];
    await held.isSent;
    const signOut = auth.signOut();
    held.answer();
    await Promise.allSettled([...results, signOut]);
    expect(auth.getState().status).toBe('guest');
    expect(api.paths()).toEqual(['refresh', 'logout']);
    expect(disk.value).toContain('signedOut');
    const request = vi.fn(async () => ({ status: 200 }));
    await expect(auth.authorized(request)).rejects.toMatchObject({ kind: 'signed_out' });
    expect(request).not.toHaveBeenCalled();
  });

  it('signs in again when that comes after the sign-out', async () => {
    const { auth } = setup();
    await auth.signIn('alice');
    const signOut = auth.signOut();
    const signIn = auth.signIn('alice');
    expect((await auth.restore()).status).toBe('signed_in');
    await Promise.all([signOut, signIn]);
    expect(auth.getState().status).toBe('signed_in');
  });

  it('holds a sign-out when storage cannot be read at that moment', async () => {
    const { auth, storage, launch, onProblem } = setup();
    await auth.signIn('alice');
    storage.read.mockRejectedValueOnce(new Error('Keychain is locked'));
    await auth.signOut();
    expect(onProblem).toHaveBeenCalledWith('storage', expect.any(Error));
    expect((await auth.restore()).status).toBe('guest');
    expect((await launch().restore()).status).toBe('guest');
  });

  it('respects an offline sign-out in another tab while this one refreshes', async () => {
    const { auth: first, api, launch } = setup('web');
    const second = launch();
    await first.signIn('alice');
    const held = holdNext(api);
    api.next.push(offline);
    const refreshed = first.restore();
    await held.isSent;
    await second.signOut();
    held.answer();
    expect((await refreshed).status).toBe('guest');
    expect((await second.restore()).status).toBe('guest');
    expect(api.paths().at(-1)).toBe('logout');
  });

  it('is a guest, not a failure, when a refresh fails after the sign-out', async () => {
    const { auth, api } = setup('native', saved('old'));
    let fail = () => {};
    api.next.push(() => new Promise((_, reject) => (fail = () => reject(new Error('Offline')))));
    const restored = auth.restore();
    await vi.waitFor(() => expect(api.post).toHaveBeenCalled());
    const signOut = auth.signOut();
    fail();
    expect((await restored).status).toBe('guest');
    await signOut;
    expect(api.paths()).toEqual(['refresh', 'logout']);
  });

  it('does not end the session that another tab started after an offline sign-out', async () => {
    const { auth: first, api, launch } = setup('web');
    const second = launch();
    await first.signIn('alice');
    api.next.push(offline);
    await first.signOut();
    api.account.id = BOB;
    await second.signIn('bob');
    const before = api.paths().filter((path) => path === 'logout').length;
    expect((await first.restore()).user?.id).toBe(BOB);
    expect(api.paths().filter((path) => path === 'logout')).toHaveLength(before);
  });
});

describe('authorized requests', () => {
  it('refreshes once for all requests that got a 401', async () => {
    const { auth, api } = setup();
    await auth.signIn('google-token');
    const request = vi.fn(async (token: string) => ({ status: token === 'access-1' ? 401 : 200 }));
    const all = await Promise.all([1, 2, 3].map(() => auth.authorized(request)));
    expect(all).toEqual([{ status: 200 }, { status: 200 }, { status: 200 }]);
    expect(api.paths()).toEqual(['google', 'refresh']);
  });

  it('tries only twice', async () => {
    const { auth } = setup();
    await auth.signIn('google-token');
    const request = vi.fn(async () => ({ status: 401 }));
    expect(await auth.authorized(request)).toEqual({ status: 401 });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('restores the session first when the app has just started', async () => {
    const { auth } = setup('native', saved('old'));
    const request = vi.fn(async (token: string) => ({ status: 200, token }));
    expect(await auth.authorized(request)).toEqual({ status: 200, token: 'access-1' });
  });

  it('never repeats a write as somebody else', async () => {
    const { auth, api } = setup('web');
    await auth.signIn('google-token');
    api.account.id = BOB; // Signed in with another tab: the cookie now belongs to Bob.
    const write = vi.fn(async () => ({ status: 401 }));
    await expect(auth.authorized(write)).rejects.toMatchObject({ kind: 'account_changed' });
    expect(write).toHaveBeenCalledOnce();
    expect(auth.getState().user?.id).toBe(BOB);
  });

  it('does not send anything for a guest or after a sign-out', async () => {
    const { auth, api } = setup();
    const request = vi.fn(async () => ({ status: 401 }));
    await expect(auth.authorized(request)).rejects.toMatchObject({ kind: 'signed_out' });
    expect(request).not.toHaveBeenCalled();

    await auth.signIn('google-token');
    api.next.push(() => reply(401));
    await expect(auth.authorized(request)).rejects.toMatchObject({ kind: 'signed_out' });
    expect(auth.getState().status).toBe('guest');

    await auth.signIn('google-token');
    request.mockImplementationOnce(async () => {
      void auth.signOut();
      return { status: 401 };
    });
    await expect(auth.authorized(request)).rejects.toMatchObject({ kind: 'signed_out' });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('keeps its errors when a client wraps it', async () => {
    const { auth } = setup();
    const send = () => auth.authorized(async () => ({ status: 200, text: async () => '{}' }));
    const failure = requestJson(send, { safeParse: (data) => ({ data }) });
    await expect(failure).rejects.toEqual(new ApiError('signed_out'));
  });
});
