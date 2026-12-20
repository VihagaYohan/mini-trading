import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';

import { createNativeAuth } from './session';
import { createNativeWatchlistClient } from './watchlist';

const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItem: (key: string) => mockStore.get(key) ?? null,
  setItem: (key: string, value: string) => void mockStore.set(key, value),
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockStore.delete(key),
}));

const API = 'https://api.example.test';
const USER = {
  id: '00000000-0000-4000-8000-000000000002',
  email: 'demo@example.com',
  name: 'Demo Reviewer',
  pictureUrl: null,
  role: 'user',
};
const session = (refreshToken: string) => ({
  platform: 'native',
  user: USER,
  accessToken: 'access-1',
  accessTokenExpiresAt: 1,
  refreshToken,
});
const json = (status: number, body: unknown) =>
  ({ status, text: async () => JSON.stringify(body) }) as unknown as Response;

const fetchMock = jest.fn<typeof fetch>();
const calls = () =>
  fetchMock.mock.calls.map(([url, init]) => ({
    url: String(url),
    body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined,
    headers: init?.headers as Record<string, string> | undefined,
  }));

beforeEach(() => {
  mockStore.clear();
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterEach(() => {
  jest.useRealTimers();
});

it('is a guest at launch without asking the API when this device never signed in', async () => {
  const auth = createNativeAuth(API);
  expect(auth.getState().status).toBe('guest');
  expect((await auth.restore()).status).toBe('guest');
  expect(fetchMock).not.toHaveBeenCalled();
});

it('signs in to the demo account as native and keeps the refresh token in SecureStore', async () => {
  fetchMock.mockResolvedValueOnce(json(200, session('refresh-1')));
  const auth = createNativeAuth(API);

  await auth.signInDemo('demo@example.com', 'MiniTrade-Demo-2026');

  expect(calls()[0]).toMatchObject({
    url: `${API}/auth/demo`,
    body: { platform: 'native', email: 'demo@example.com', password: 'MiniTrade-Demo-2026' },
  });
  expect(auth.getState()).toMatchObject({ status: 'signed_in', user: { name: 'Demo Reviewer' } });
  expect(JSON.parse(mockStore.get('auth.session') ?? '{}')).toMatchObject({
    refreshToken: 'refresh-1',
  });
  expect(mockStore.get('auth.signed-in')).toBe('1');
});

it('restores a saved session at the next launch with the refresh token', async () => {
  mockStore.set('auth.session', JSON.stringify({ refreshToken: 'refresh-1' }));
  mockStore.set('auth.signed-in', '1');
  fetchMock.mockResolvedValueOnce(json(200, session('refresh-2')));
  const auth = createNativeAuth(API);

  expect((await auth.restore()).status).toBe('signed_in');
  expect(calls()[0]).toMatchObject({
    url: `${API}/auth/refresh`,
    body: { platform: 'native', refreshToken: 'refresh-1' },
  });
});

it('signs out on the device at once and tells the API', async () => {
  fetchMock.mockResolvedValueOnce(json(200, session('refresh-1')));
  fetchMock.mockResolvedValueOnce(json(204, ''));
  const auth = createNativeAuth(API);
  await auth.signInDemo('demo@example.com', 'MiniTrade-Demo-2026');

  await auth.signOut();

  expect(auth.getState().status).toBe('guest');
  expect(calls()[1]).toMatchObject({
    url: `${API}/auth/logout`,
    body: { refreshToken: 'refresh-1' },
  });
  expect(mockStore.has('auth.session')).toBe(false);
  expect(mockStore.get('auth.signed-in')).toBe('0');
});

it('merges the guest stars into the account with the access token', async () => {
  mockStore.set('watchlist.guest', JSON.stringify({ version: 1, items: [] }));
  fetchMock.mockResolvedValueOnce(json(200, session('refresh-1')));
  fetchMock.mockResolvedValueOnce(json(200, { items: [], added: 0 }));
  const auth = createNativeAuth(API);
  const watchlist = createNativeWatchlistClient(auth, API);
  await auth.signInDemo('demo@example.com', 'MiniTrade-Demo-2026');

  await watchlist.mergeGuestWatchlist();

  expect(calls()[1]).toMatchObject({
    url: `${API}/watchlist/merge`,
    headers: { authorization: 'Bearer access-1' },
  });
  watchlist.dispose();
});

it('stays a guest without an API address', async () => {
  const auth = createNativeAuth(undefined);
  expect(auth.available).toBe(false);
  await expect(auth.signInDemo('demo@example.com', 'x')).rejects.toMatchObject({ kind: 'network' });
});
