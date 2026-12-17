import { MAX_WATCHLIST_ITEMS } from '@mini/contracts';
import Fastify from 'fastify';
import { expect, it, vi } from 'vitest';
import { registerErrorHandling } from '../src/adapters/in/http/errors';
import { registerWatchlistRoutes } from '../src/adapters/in/http/watchlist.routes';
import { StockNotFoundError, WatchlistFullError } from '../src/application/errors';
import type { WatchlistStore } from '../src/application/ports/watchlist';
import { Watchlist } from '../src/application/watchlist';

const owner = crypto.randomUUID();
const headers = { authorization: 'Bearer valid', 'x-user-id': crypto.randomUUID() };
const star = { symbol: 'AAPL', addedAt: 42 };

function fixture() {
  const store = {
    list: vi.fn<WatchlistStore['list']>().mockResolvedValue([star]),
    insert: vi.fn<WatchlistStore['insert']>().mockResolvedValue({ items: [star], added: 1 }),
    remove: vi.fn<WatchlistStore['remove']>().mockResolvedValue([]),
  };
  const lists = new Watchlist(store, { now: () => 42 }, MAX_WATCHLIST_ITEMS);
  const app = Fastify();
  registerErrorHandling(app);
  registerWatchlistRoutes(app, lists, {
    verifyAccessToken: async (token) => (token === 'valid' ? owner : null),
  });
  return { app, lists, store };
}

it('uses server time for adds and deduplicates guest stars by earliest time', async ({
  onTestFinished,
}) => {
  const { lists, store, app } = fixture();
  onTestFinished(() => app.close());
  await lists.add(owner, 'AAPL');
  expect(store.insert).toHaveBeenCalledWith(owner, [star], MAX_WATCHLIST_ITEMS);
  await lists.merge(owner, [{ ...star, addedAt: 55 }, star, { ...star, addedAt: 90 }]);
  expect(store.insert).toHaveBeenLastCalledWith(owner, [star], MAX_WATCHLIST_ITEMS);
});

it('does not let a device clock that is ahead pin a star to the top', async () => {
  const { lists, store } = fixture();
  await lists.merge(owner, [{ symbol: 'AAPL', addedAt: 9_999 }]);
  expect(store.insert).toHaveBeenCalledWith(owner, [star], MAX_WATCHLIST_ITEMS);
});

it('rejects absent and invalid credentials before any store access', async ({ onTestFinished }) => {
  const { app, store } = fixture();
  onTestFinished(() => app.close());
  for (const method of ['GET', 'PUT', 'DELETE', 'POST'] as const) {
    const url =
      method === 'GET' ? '/watchlist' : method === 'POST' ? '/watchlist/merge' : '/watchlist/AAPL';
    for (const authorization of [undefined, 'Bearer expired', 'Basic valid']) {
      const response = await app.inject({
        method,
        url,
        headers: { ...(authorization ? { authorization } : {}), 'x-user-id': owner },
      });
      expect(response.statusCode).toBe(401);
      expect(response.headers['www-authenticate']).toBe('Bearer');
      expect(response.json().error.code).toBe('unauthenticated');
    }
  }
  for (const fn of Object.values(store)) expect(fn).not.toHaveBeenCalled();
});

it('scopes every operation to the verified session despite spoofed fields', async ({
  onTestFinished,
}) => {
  const { app, store } = fixture();
  onTestFinished(() => app.close());
  const userId = headers['x-user-id'];
  expect(
    (await app.inject({ method: 'GET', url: '/watchlist?userId=' + userId, headers })).json(),
  ).toEqual({ items: [star] });
  expect(store.list).toHaveBeenCalledWith(owner);
  expect(
    (
      await app.inject({ method: 'PUT', url: '/watchlist/AAPL', headers, payload: { userId } })
    ).json(),
  ).toEqual({ items: [star] });
  expect(store.insert).toHaveBeenCalledWith(owner, [star], MAX_WATCHLIST_ITEMS);
  expect((await app.inject({ method: 'DELETE', url: '/watchlist/AAPL', headers })).json()).toEqual({
    items: [],
  });
  expect(store.remove).toHaveBeenCalledWith(owner, 'AAPL');
  const response = await app.inject({
    method: 'POST',
    url: '/watchlist/merge',
    headers,
    payload: { userId, items: [{ ...star, userId }] },
  });
  expect(response.json()).toEqual({ items: [star], added: 1 });
  expect(store.insert).toHaveBeenCalledTimes(2);
  expect(store.insert).toHaveBeenLastCalledWith(owner, [star], MAX_WATCHLIST_ITEMS);
});

it('validates inputs and maps missing stocks and capacity conflicts', async ({
  onTestFinished,
}) => {
  const { app, store } = fixture();
  onTestFinished(() => app.close());
  const put = (symbol: string) =>
    app.inject({ method: 'PUT', url: '/watchlist/' + symbol, headers });
  expect((await put('bad')).statusCode).toBe(400);
  for (const items of [[{ ...star, addedAt: -1 }], Array(MAX_WATCHLIST_ITEMS + 1).fill(star)]) {
    expect(
      (await app.inject({ method: 'POST', url: '/watchlist/merge', headers, payload: { items } }))
        .statusCode,
    ).toBe(400);
  }
  expect(store.insert).not.toHaveBeenCalled();
  store.insert
    .mockRejectedValueOnce(new StockNotFoundError('XYZ'))
    .mockRejectedValueOnce(new WatchlistFullError());
  expect((await put('XYZ')).statusCode).toBe(404);
  expect((await put('AAPL')).statusCode).toBe(409);
});
