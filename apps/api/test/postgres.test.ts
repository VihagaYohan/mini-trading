import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import { sessionResponseSchema } from '@mini/contracts';
import { MAX_WATCHLIST_ITEMS } from '@mini/contracts';
import { PostgresWatchlist } from '../src/adapters/out/postgres/watchlist';
import { Watchlist } from '../src/application/watchlist';
import { StockNotFoundError, WatchlistFullError } from '../src/application/errors';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { count } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { expect, it } from 'vitest';
import { readClosedCandles } from '../src/adapters/out/postgres/history';
import {
  minute,
  hour,
  day,
  stock,
  appUser,
  refreshToken,
  watchlistItem,
} from '../src/adapters/out/postgres/schema';
import { seedMarket } from '../src/adapters/out/postgres/seed';
import { SEED_STOCKS } from '../src/adapters/out/seed-stocks';
import { PriceModel, REFERENCE_DAY } from '../src/domain/price-model';
import { MINUTE, HOUR, DAY, startOfDay } from '../src/domain/time';

it('migrates and reseeds closed simulator history on fresh Postgres', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const client = postgres(container.getConnectionUri());
  try {
    const db = drizzle(client);
    const seed = 73;
    for (let i = 0; i < 2; i++) {
      await migrate(db, { migrationsFolder: './drizzle' });
      await seedMarket(db, seed);
    }
    const stocks = await db.select().from(stock).orderBy(stock.id);
    expect(stocks.map((s) => s.symbol)).toEqual(SEED_STOCKS.map((s) => s.symbol));
    const first = SEED_STOCKS[0]!;
    const model = new PriceModel({ ...first, seed });
    const end = startOfDay(REFERENCE_DAY);
    for (const [table, resolution, interval, size] of [
      [minute, '1m', MINUTE, 1440],
      [hour, '1h', HOUR, 720],
      [day, '1d', DAY, 1825],
    ] as const) {
      expect(await db.select({ n: count() }).from(table)).toEqual([{ n: size * stocks.length }]);
      const from = end - 3 * interval;
      expect(await readClosedCandles(db, first.symbol, resolution, from, end - interval)).toEqual(
        model.candles(from, end, interval).slice(0, 2),
      );
      expect(await readClosedCandles(db, first.symbol, resolution, end, end + interval)).toEqual(
        [],
      );
    }
    const [existing] = await db.select().from(day).limit(1);
    if (!existing) throw new Error('Missing daily candle');
    await expect(db.insert(day).values(existing)).rejects.toMatchObject({
      cause: { code: '23505' },
    });
    await expect(db.insert(day).values({ ...existing, stockId: -1 })).rejects.toMatchObject({
      cause: { code: '23503' },
    });
    await expect(
      db.insert(day).values({ ...existing, bucketStart: new Date(end + 1) }),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
    await expect(
      db.insert(day).values({ ...existing, bucketStart: new Date(end), volume: -1 }),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  } finally {
    await client.end();
    await container.stop();
  }
}, 180_000);

it('isolates watchlists and serializes changes at capacity', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const client = postgres(container.getConnectionUri());
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: './drizzle' });
    const a = crypto.randomUUID(),
      b = crypto.randomUUID();
    await db.insert(appUser).values([{ id: a }, { id: b }]);
    const symbols = Array.from({ length: MAX_WATCHLIST_ITEMS + 1 }, (_, i) => 'S' + i);
    await db
      .insert(stock)
      .values(symbols.map((symbol) => ({ symbol, name: symbol, exchange: 'NYSE' })));
    const lists = new Watchlist(new PostgresWatchlist(db), { now: () => 50 }, MAX_WATCHLIST_ITEMS);
    const first = { symbol: 'S0', addedAt: 20 };
    expect(await lists.merge(a, [first, first])).toEqual({ items: [first], added: 1 });
    expect(await lists.merge(a, [{ ...first, addedAt: 10 }])).toEqual({ items: [first], added: 0 });
    expect(await lists.add(a, 'S0')).toEqual([first]);
    expect(await lists.list(b)).toEqual([]);
    await lists.add(b, 'S0');
    await lists.remove(a, 'S0');
    expect(await lists.remove(a, 'S0')).toEqual([]);
    expect(await lists.list(b)).toEqual([{ symbol: 'S0', addedAt: 50 }]);
    await expect(lists.merge(a, [first, { symbol: 'UNKNOWN', addedAt: 1 }])).rejects.toThrow(
      StockNotFoundError,
    );
    expect(await lists.list(a)).toEqual([]);
    await lists.merge(
      a,
      symbols.slice(2).map((symbol, addedAt) => ({ symbol, addedAt })),
    );
    const results = await Promise.allSettled([lists.add(a, 'S0'), lists.add(a, 'S1')]);
    expect(results.filter((r) => r.status === 'rejected')).toEqual([
      { status: 'rejected', reason: expect.any(WatchlistFullError) },
    ]);
    const all = await lists.list(a);
    expect(all).toHaveLength(MAX_WATCHLIST_ITEMS);
    expect(all[0]?.addedAt).toBe(MAX_WATCHLIST_ITEMS - 2);
    const [row] = await db.select().from(watchlistItem).limit(1);
    if (!row) throw new Error('Missing watchlist row');
    await expect(db.insert(watchlistItem).values(row)).rejects.toMatchObject({
      cause: { code: '23505' },
    });
    await expect(
      db.insert(watchlistItem).values({ ...row, userId: crypto.randomUUID() }),
    ).rejects.toMatchObject({ cause: { code: '23503' } });
  } finally {
    await client.end();
    await container.stop();
  }
}, 120000);

it('binds Google sessions to isolated watchlists and rotates web and native credentials', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const url = container.getConnectionUri();
  const client = postgres(url);
  let now = Date.now();
  const app = await buildApp(
    loadConfig({
      DATABASE_URL: url,
      GOOGLE_CLIENT_IDS: 'test.apps.googleusercontent.com',
      LOG_LEVEL: 'silent',
    }),
    { now: () => now },
    {
      async verify(subject) {
        return subject === 'bad'
          ? null
          : { subject, email: 'same@example.org', name: subject, pictureUrl: null };
      },
    },
  );
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: './drizzle' });
    await db.insert(stock).values({ symbol: 'AAPL', name: 'Apple', exchange: 'NASDAQ' });
    const post = (
      action: string,
      payload: Record<string, string>,
      cookie = '',
      origin = 'http://localhost:5173',
    ) =>
      app.inject({ method: 'POST', url: '/auth/' + action, payload, headers: { cookie, origin } });
    const list = (access: string) =>
      app.inject({
        method: 'GET',
        url: '/watchlist',
        headers: { authorization: 'Bearer ' + access },
      });
    const native = { platform: 'native' };
    const web = { platform: 'web' };
    expect((await post('google', native)).statusCode).toBe(400);
    expect((await post('google', { ...native, idToken: 'bad' })).statusCode).toBe(401);
    expect(await db.select().from(appUser)).toHaveLength(0);
    const login = await post('google', { ...native, idToken: 'alice' });
    expect(login.headers['set-cookie']).toBeUndefined();
    const a = sessionResponseSchema.parse(login.json());
    if (a.platform !== 'native') throw new Error('Expected native session');
    expect((await list(a.refreshToken)).statusCode).toBe(401);
    const merge = await app.inject({
      method: 'POST',
      url: '/watchlist/merge',
      headers: { authorization: 'Bearer ' + a.accessToken },
      payload: { items: [{ symbol: 'AAPL', addedAt: 10 }] },
    });
    expect(merge.json()).toMatchObject({ added: 1 });
    const stored = await db.select().from(refreshToken);
    expect(stored).toHaveLength(1);
    expect(JSON.stringify(stored)).not.toContain(a.refreshToken);
    expect(JSON.stringify(stored)).not.toContain(a.accessToken);
    const noOrigin = await app.inject({
      method: 'POST',
      url: '/auth/google',
      payload: { ...web, idToken: 'bob' },
    });
    expect(noOrigin.statusCode).toBe(401);
    const browser = await post('google', { ...web, idToken: 'bob' });
    const b = sessionResponseSchema.parse(browser.json());
    expect(b.user.id).not.toBe(a.user.id);
    expect(b).not.toHaveProperty('refreshToken');
    expect(browser.headers['cache-control']).toBe('no-store');
    expect(browser.cookies[0]).toMatchObject({ httpOnly: true, secure: true, sameSite: 'None' });
    expect((await list(b.accessToken)).json()).toEqual({ items: [] });
    const cookie = String(browser.headers['set-cookie']).split(';')[0]!;
    expect((await post('refresh', web, cookie, 'https://evil.example')).statusCode).toBe(401);
    expect(
      (await post('refresh', { ...native, refreshToken: browser.cookies[0]!.value })).statusCode,
    ).toBe(401);
    expect((await post('refresh', { ...web, refreshToken: a.refreshToken })).statusCode).toBe(401);
    const refreshed = await post('refresh', web, cookie);
    expect(refreshed.statusCode).toBe(200);
    expect(refreshed.json()).not.toHaveProperty('refreshToken');
    expect((await post('refresh', web, cookie)).statusCode).toBe(401);
    expect((await list(b.accessToken)).statusCode).toBe(401);
    const nextCookie = String(refreshed.headers['set-cookie']).split(';')[0]!;
    const logout = await post('logout', web, nextCookie);
    expect(logout.statusCode).toBe(204);
    expect(logout.cookies[0]!.value).toBe('');
    expect((await post('refresh', web, nextCookie)).statusCode).toBe(401);
    now = a.accessTokenExpiresAt;
    expect((await list(a.accessToken)).statusCode).toBe(401);
    const rotate = () => post('refresh', { ...native, refreshToken: a.refreshToken });
    const results = await Promise.all([rotate(), rotate()]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([200, 401]);
    const next = results.find((r) => r.statusCode === 200)!.json();
    expect(next.refreshToken).not.toBe(a.refreshToken);
    expect((await list(next.accessToken)).json().items).toHaveLength(1);
    const revoke = () => post('logout', { ...native, refreshToken: next.refreshToken });
    expect((await revoke()).statusCode).toBe(204);
    expect((await revoke()).statusCode).toBe(204);
    expect((await list(next.accessToken)).statusCode).toBe(401);
    const again = (await post('google', { ...native, idToken: 'alice' })).json();
    expect(again.user.id).toBe(a.user.id);
    expect((await list(again.accessToken)).json().items).toHaveLength(1);
    now += 30 * 86400000;
    expect(
      (await post('refresh', { ...native, refreshToken: again.refreshToken })).statusCode,
    ).toBe(401);
  } finally {
    await app.close();
    await client.end();
    await container.stop();
  }
}, 120000);
