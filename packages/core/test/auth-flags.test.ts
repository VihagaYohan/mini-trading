import { expect, it, vi } from 'vitest';
import { createAuthClient } from '../src/auth';
import { readFlag } from '../src/flags';

const web = {
  platform: 'web',
  accessToken: 'access',
  accessTokenExpiresAt: 4102444800000,
  user: {
    id: 'ad1a500d-9205-421a-8dd0-10957dce8177',
    email: 'test@example.com',
    name: 'Test',
    pictureUrl: null,
    role: 'user',
  },
};

function reply(body: unknown, status = 200) {
  return { status, text: async () => JSON.stringify(body) };
}

it('keeps web refresh credentials in cookies and retries only once', async () => {
  const post = vi.fn(async () => reply(web));
  const auth = createAuthClient({ platform: 'web', post });
  await auth.signIn('google');
  expect(post).toHaveBeenCalledWith(
    '/auth/google',
    { platform: 'web', idToken: 'google' },
    'include',
  );
  const send = vi.fn(async () => ({ status: 401 }));
  expect(await auth.authorized(send)).toEqual({ status: 401 });
  expect(send).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenLastCalledWith('/auth/refresh', { platform: 'web' }, 'include');
});

function native() {
  let token: string | null = 'first';
  const storage = {
    read: async () => token,
    write: async (value: string) => {
      token = value;
    },
    clear: async () => {
      token = null;
    },
  };
  const post = vi.fn(async () => reply({ ...web, platform: 'native', refreshToken: 'second' }));
  return { auth: createAuthClient({ platform: 'native', storage, post }), storage, post };
}

it('shares refresh, hides the rotated token and revokes it on logout', async () => {
  const { auth, storage, post } = native();
  const results = await Promise.all([auth.refresh(), auth.refresh()]);
  expect(post).toHaveBeenCalledTimes(1);
  expect(results[0]).not.toHaveProperty('refreshToken');
  expect(await storage.read()).toBe('second');
  post.mockResolvedValueOnce(reply(null, 204));
  await auth.logout();
  expect(post).toHaveBeenLastCalledWith(
    '/auth/logout',
    { platform: 'native', refreshToken: 'second' },
    'omit',
  );
  expect(await storage.read()).toBeNull();
  expect(auth.current()).toBeNull();
});

it('prevents late refresh from restoring state even if logout fails', async () => {
  const { auth, storage, post } = native();
  const rotation = auth.refresh();
  const logout = auth.logout();
  post.mockResolvedValueOnce(reply({ ...web, platform: 'native', refreshToken: 'late' }));
  post.mockRejectedValueOnce(new Error('offline'));
  await expect(rotation).rejects.toThrow('Session changed');
  await expect(logout).rejects.toMatchObject({ kind: 'network' });
  expect(auth.current()).toBeNull();
  expect(await storage.read()).toBeNull();
  await expect(auth.refresh()).rejects.toThrow('Signed out');
});

it('allows recovery after transient errors and clears rejected credentials', async () => {
  const { auth, storage, post } = native();
  post.mockResolvedValueOnce(reply(null, 503));
  await expect(auth.refresh()).rejects.toMatchObject({ status: 503 });
  expect(await storage.read()).toBe('first');
  await auth.refresh();
  post.mockResolvedValueOnce(reply(null, 401));
  await expect(auth.refresh()).rejects.toMatchObject({ status: 401 });
  expect(auth.current()).toBeNull();
  expect(await storage.read()).toBeNull();
});

const wrongPlatform = { ...web, platform: 'native', refreshToken: 'x' };

it.each([{}, { ...web, refreshToken: 'leak' }, wrongPlatform])(
  'rejects invalid or cross-platform sessions',
  async (body) => {
    const auth = createAuthClient({ platform: 'web', post: async () => reply(body) });
    await expect(auth.refresh()).rejects.toMatchObject({ kind: 'invalid_response' });
    expect(auth.current()).toBeNull();
  },
);

it('uses safe offline defaults and honors explicit decisions', () => {
  const read = vi.fn<() => boolean | undefined>();
  const flags = { read, subscribe: () => () => undefined };
  expect(readFlag(null, 'arabic-language')).toBe(true);
  for (const key of ['chart-scrubbing', 'cms-home', 'cms-live-reload', 'price-alerts', 'unknown'])
    expect(readFlag(flags, key)).toBe(false);
  read.mockImplementationOnce(() => {
    throw new Error('offline');
  });
  expect(readFlag(flags, 'price-alerts')).toBe(false);
  read.mockReturnValueOnce(false).mockReturnValueOnce(true);
  expect(readFlag(flags, 'arabic-language')).toBe(false);
  expect(readFlag(flags, 'chart-scrubbing')).toBe(true);
});
