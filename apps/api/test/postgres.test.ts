import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';
import {
  MAX_WATCHLIST_ITEMS,
  cmsActivityResponseSchema,
  cmsTranslationsResponseSchema,
  pageSchema,
  pageVersionsResponseSchema,
  sessionResponseSchema,
} from '@mini/contracts';
import { PostgresWatchlist } from '../src/adapters/out/postgres/watchlist';
import { Watchlist } from '../src/application/watchlist';
import { PostgresSessions } from '../src/adapters/out/postgres/sessions';
import { PostgresPages } from '../src/adapters/out/postgres/pages';
import { Auth } from '../src/application/auth';
import {
  PageConflictError,
  PageReleaseValidationError,
  StockNotFoundError,
  UnauthenticatedError,
  WatchlistFullError,
} from '../src/application/errors';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { and, count, eq } from 'drizzle-orm';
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
  cmsPage,
  cmsPageVersion,
  refreshToken,
  watchlistItem,
} from '../src/adapters/out/postgres/schema';
import { seedMarket, seedStocks } from '../src/adapters/out/postgres/seed';
import { CMS_SEED_PAGES, seedCmsPages } from '../src/adapters/out/postgres/seed-cms';
import { SEED_STOCKS } from '../src/adapters/out/seed-stocks';
import { PriceModel, REFERENCE_DAY } from '../src/domain/price-model';
import { MINUTE, HOUR, DAY, startOfDay } from '../src/domain/time';

it('preserves legacy drafts, records explicit release operations and orders tied Activity rows consistently', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const client = postgres(container.getConnectionUri());
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: './drizzle' });
    const store = new PostgresPages(db);
    const actor = crypto.randomUUID();
    await db.insert(appUser).values({ id: actor, name: 'Editor', email: 'editor@example.test' });
    const content = {
      schemaVersion: 1,
      slug: 'home',
      kind: 'home' as const,
      title: { en: 'Home', ar: 'الرئيسية' },
      sections: [],
    };
    const home = await store.create(content, actor, 1);
    await store.publish('home', 'First release', actor, 2);
    // Simulate a pre-0005 pending edit whose revision was backfilled to its published version.
    const legacyDraft = { ...content, title: { en: 'Legacy draft', ar: 'مسودة' } };
    await db
      .update(cmsPage)
      .set({
        draftContent: legacyDraft,
        titleEn: legacyDraft.title.en,
        titleAr: legacyDraft.title.ar,
        draftUpdatedAt: 2,
      })
      .where(eq(cmsPage.id, home.summary.id));
    expect(await store.listActivity(10)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'draft_saved', pageTitle: 'Legacy draft', version: 1 }),
      ]),
    );

    await store.publish('home', 'Rollback to version 1', actor, 3);
    expect((await store.listActivity(10))[0]).toMatchObject({
      type: 'published',
      releaseNote: 'Rollback to version 1',
      version: 2,
    });
    await store.rollback('home', 1, actor, 4);
    expect((await store.listActivity(10))[0]).toMatchObject({ type: 'rolled_back', version: 3 });

    // Legacy rollback notes remain readable when operation metadata is absent.
    await db
      .update(cmsPageVersion)
      .set({ releaseOperation: null })
      .where(and(eq(cmsPageVersion.pageId, home.summary.id), eq(cmsPageVersion.version, 3)));
    expect((await store.listActivity(10))[0]).toMatchObject({ type: 'rolled_back', version: 3 });

    for (const slug of ['a', 'b', 'c', 'd', 'e', 'f']) {
      await store.create({ ...content, slug, kind: 'custom' }, actor, 5);
      if (['a', 'c', 'e'].includes(slug)) await store.publish(slug, undefined, actor, 5);
    }
    const all = await store.listActivity(20);
    expect(await store.listActivity(2)).toEqual(all.slice(0, 2));
  } finally {
    await client.end();
    await container.stop();
  }
}, 120_000);

it('preserves edited CMS drafts and published history when demo pages are reseeded', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const client = postgres(container.getConnectionUri());
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: './drizzle' });
    await seedCmsPages(db);
    const store = new PostgresPages(db);
    expect(await store.list()).toHaveLength(CMS_SEED_PAGES.length);
    const home = await store.get('home');
    if (!home) throw new Error('Missing seeded home page');

    const actor = crypto.randomUUID();
    await db.insert(appUser).values({ id: actor, name: 'Editor' });
    await store.saveDraft(
      'home',
      { ...home.draft, title: { en: 'Edited', ar: 'محرر' } },
      actor,
      2_000,
    );
    await store.publish('home', undefined, actor, 3_000);
    await store.saveDraft(
      'home',
      { ...home.draft, title: { en: 'New draft', ar: 'مسودة' } },
      actor,
      4_000,
    );
    const before = await store.get('home');

    await seedCmsPages(db);

    expect(await store.get('home')).toEqual(before);
    expect(await store.list()).toHaveLength(CMS_SEED_PAGES.length);

    if (!before?.summary.draftVersion) throw new Error('Missing draft revision');
    const revision = {
      draftVersion: before.summary.draftVersion,
      publishedVersion: before.summary.publishedVersion,
    };
    const results = await Promise.allSettled([
      store.saveDraft('home', before.draft, actor, 5_000, revision),
      store.saveDraft('home', before.draft, actor, 5_001, revision),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toEqual([
      { status: 'rejected', reason: expect.any(PageConflictError) },
    ]);
    const current = await store.get('home');
    if (!current?.summary.draftVersion) throw new Error('Missing draft revision');
    const nextRevision = {
      draftVersion: current.summary.draftVersion,
      publishedVersion: current.summary.publishedVersion,
    };
    await store.publish('home', 'Reviewed', actor, 6_000, nextRevision);
    await expect(
      store.publish('home', 'Stale publish', actor, 6_001, nextRevision),
    ).rejects.toThrow(PageConflictError);
    await expect(store.rollback('home', 5, actor, 6_002, nextRevision)).rejects.toThrow(
      PageConflictError,
    );

    const release = await store.get('home');
    if (!release) throw new Error('Missing release');
    const invalid = {
      ...release.draft,
      sections: [
        {
          id: 'external',
          widget: 'heroBanner',
          version: 1,
          props: { title: { en: 'External', ar: 'خارجي' }, ctaLabel: { en: 'Open', ar: 'افتح' } },
          data: null,
          actions: { onCtaPress: { type: 'openUrl', url: 'https://unapproved.example.org/' } },
        },
      ],
    };
    await store.saveDraft('home', invalid, actor, 7_000);
    await expect(store.publish('home', 'Invalid external link', actor, 7_001)).rejects.toThrow(
      PageReleaseValidationError,
    );
    expect((await store.get('home'))?.published).toEqual(release.published);
  } finally {
    await client.end();
    await container.stop();
  }
}, 120_000);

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
    const lists = new Watchlist(
      new PostgresWatchlist(db),
      { now: () => 1_000 },
      MAX_WATCHLIST_ITEMS,
    );
    const first = { symbol: 'S0', addedAt: 20 };
    expect(await lists.merge(a, [first, first])).toEqual({ items: [first], added: 1 });
    expect(await lists.merge(a, [{ ...first, addedAt: 10 }])).toEqual({ items: [first], added: 0 });
    expect(await lists.add(a, 'S0')).toEqual([first]);
    expect(await lists.list(b)).toEqual([]);
    await lists.add(b, 'S0');
    await lists.remove(a, 'S0');
    expect(await lists.remove(a, 'S0')).toEqual([]);
    expect(await lists.list(b)).toEqual([{ symbol: 'S0', addedAt: 1_000 }]);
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
    expect(all[0]?.addedAt).toBe(1_000);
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
    // Another tab that sent the old cookie at the same time, or a retry after a lost response.
    now += 30_000;
    const otherTab = await post('refresh', web, cookie);
    expect(otherTab.statusCode).toBe(200);
    for (const access of [b.accessToken, refreshed.json().accessToken, otherTab.json().accessToken])
      expect((await list(access)).statusCode).toBe(200);
    const nextCookie = String(refreshed.headers['set-cookie']).split(';')[0]!;
    const logout = await post('logout', web, nextCookie);
    expect(logout.statusCode).toBe(204);
    expect(logout.cookies[0]!.value).toBe('');
    expect((await post('refresh', web, nextCookie)).statusCode).toBe(401);
    for (const access of [b.accessToken, otherTab.json().accessToken])
      expect((await list(access)).statusCode).toBe(401);
    now = a.accessTokenExpiresAt;
    expect((await list(a.accessToken)).statusCode).toBe(401);
    const rotate = () => post('refresh', { ...native, refreshToken: a.refreshToken });
    const results = await Promise.all([rotate(), rotate()]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([200, 200]);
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

it('ends a session family on reuse, after its lifetime and on a sign-out during a refresh', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const client = postgres(container.getConnectionUri());
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: './drizzle' });
    let now = 1_000_000;
    let count = 0;
    const clock = { now: () => now };
    const sessions = new PostgresSessions(db, clock);
    const google = {
      verify: async (subject: string) => ({
        subject,
        email: 'a@example.org',
        name: 'A',
        pictureUrl: null,
      }),
    };
    const auth = new Auth(google, sessions, clock, () => `token-${count++}`);
    const oneDay = 86_400_000;

    // Someone copied a token and used it first. The owner's next refresh ends it for both.
    const owner = (await auth.signIn('alice', 'native')).credentials;
    const otherDevice = (await auth.signIn('alice', 'native')).credentials;
    const thief = (await auth.refresh(owner.refreshToken, 'native')).credentials;
    now += 30_001;
    await expect(auth.refresh(owner.refreshToken, 'native')).rejects.toThrow(UnauthenticatedError);
    await expect(auth.refresh(thief.refreshToken, 'native')).rejects.toThrow(UnauthenticatedError);
    expect(await sessions.verifyAccessToken(thief.accessToken)).toBeNull();
    expect(await sessions.verifyAccessToken(otherDevice.accessToken)).not.toBeNull();

    // Used every 20 days, a session still ends after 90. Replaced pairs go when they expire.
    let current = (await auth.signIn('bob', 'native')).credentials;
    const ends = now + 90 * oneDay;
    for (let use = 0; use < 4; use++) {
      now += 20 * oneDay;
      current = (await auth.refresh(current.refreshToken, 'native')).credentials;
    }
    now = ends - 1;
    current = (await auth.refresh(current.refreshToken, 'native')).credentials;
    const rows = await db.select().from(refreshToken);
    expect(rows.filter(({ familyExpiresAt }) => familyExpiresAt === ends)).toHaveLength(3);
    now = ends;
    await expect(auth.refresh(current.refreshToken, 'native')).rejects.toThrow(
      UnauthenticatedError,
    );

    // Whichever comes first, no pair survives a sign-out.
    for (let round = 0; round < 20; round++) {
      const { credentials } = await auth.signIn(`user-${round}`, 'web');
      const [refreshed] = await Promise.allSettled([
        auth.refresh(credentials.refreshToken, 'web'),
        auth.logout(credentials.refreshToken, 'web'),
      ]);
      if (refreshed.status === 'fulfilled') {
        const { accessToken } = refreshed.value.credentials;
        expect(await sessions.verifyAccessToken(accessToken)).toBeNull();
      }
    }
  } finally {
    await client.end();
    await container.stop();
  }
}, 120_000);

it('adds new stocks with every migration, without touching candles', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const client = postgres(container.getConnectionUri());
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: './drizzle' });
    await db.insert(stock).values({ symbol: 'AAPL', name: 'Old name', exchange: 'NASDAQ' });
    await seedStocks(db);
    await seedStocks(db);
    const stocks = await db.select().from(stock);
    expect(stocks).toHaveLength(SEED_STOCKS.length);
    expect(stocks.find(({ symbol }) => symbol === 'AAPL')?.name).toBe('Apple Inc.');
    expect(await db.select().from(day)).toEqual([]);
  } finally {
    await client.end();
    await container.stop();
  }
}, 120_000);

it('publishes, serves, and rolls back CMS pages for allowlisted admins', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const url = container.getConnectionUri();
  const client = postgres(url);
  const now = 1_700_000_000_000;
  const app = await (async () => {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: './drizzle' });
    return buildApp(
      loadConfig({
        DATABASE_URL: url,
        GOOGLE_CLIENT_IDS: 'test.apps.googleusercontent.com',
        CMS_ADMIN_EMAILS: 'admin@example.org',
        LOG_LEVEL: 'silent',
      }),
      { now: () => now },
      {
        async verify(subject) {
          return {
            subject,
            email: subject === 'admin' ? 'admin@example.org' : 'user@example.org',
            name: subject,
            pictureUrl: null,
          };
        },
      },
    );
  })();
  try {
    const login = async (subject: string) => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/google',
        payload: { platform: 'native', idToken: subject },
      });
      return sessionResponseSchema.parse(response.json()).accessToken;
    };
    const admin = await login('admin');
    const user = await login('user');
    const authorization = (accessToken: string) => ({ authorization: `Bearer ${accessToken}` });
    const activity = async () =>
      cmsActivityResponseSchema.parse(
        (
          await app.inject({ method: 'GET', url: '/cms/activity', headers: authorization(admin) })
        ).json(),
      );
    const firstDraft = {
      schemaVersion: 1,
      slug: 'home',
      kind: 'home',
      title: { en: 'Home', ar: 'الرئيسية' },
      sections: [],
    };
    const secondDraft = { ...firstDraft, title: { en: 'Markets', ar: 'الأسواق' } };

    expect((await app.inject({ method: 'GET', url: '/pages/home' })).statusCode).toBe(404);
    expect(
      (
        await app.inject({
          method: 'GET',
          url: '/cms/pages',
          headers: authorization(user),
        })
      ).statusCode,
    ).toBe(403);
    const created = await app.inject({
      method: 'POST',
      url: '/cms/pages',
      headers: authorization(admin),
      payload: firstDraft,
    });
    expect(created.statusCode).toBe(201);
    expect(created.json()).toMatchObject({
      summary: { slug: 'home', publishedVersion: null, draftVersion: 1, lastEditedBy: 'admin' },
    });
    expect(await activity()).toEqual([
      expect.objectContaining({
        type: 'created',
        pageSlug: 'home',
        pageTitle: 'Home',
        version: 1,
        actor: 'admin@example.org',
        actorName: 'admin',
        releaseNote: null,
      }),
    ]);
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/cms/pages',
          headers: authorization(admin),
          payload: firstDraft,
        })
      ).statusCode,
    ).toBe(409);

    const published = await app.inject({
      method: 'POST',
      url: '/cms/pages/home/publish',
      headers: authorization(admin),
      payload: {},
    });
    expect(published.statusCode).toBe(200);
    expect(pageSchema.parse(published.json().published)).toMatchObject({
      version: 1,
      title: firstDraft.title,
    });
    expect(
      pageSchema.parse((await app.inject({ method: 'GET', url: '/pages/home' })).json()),
    ).toMatchObject({
      version: 1,
      title: firstDraft.title,
    });

    const mismatchedDraft = await app.inject({
      method: 'PUT',
      url: '/cms/pages/home/draft',
      headers: authorization(admin),
      payload: { ...secondDraft, slug: 'other' },
    });
    expect(mismatchedDraft.statusCode).toBe(400);
    expect(
      (
        await app.inject({
          method: 'PUT',
          url: '/cms/pages/home/draft',
          headers: authorization(admin),
          payload: secondDraft,
        })
      ).statusCode,
    ).toBe(200);
    const changedTranslations = cmsTranslationsResponseSchema.parse(
      (
        await app.inject({ method: 'GET', url: '/cms/translations', headers: authorization(admin) })
      ).json(),
    );
    expect(changedTranslations.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: 'page.home.title',
          pageSlug: 'home',
          sectionId: null,
          fieldPath: 'title',
          en: 'Markets',
          status: 'changed',
        }),
      ]),
    );
    expect(await activity()).toEqual([
      expect.objectContaining({
        type: 'draft_saved',
        pageTitle: 'Markets',
        version: 2,
        releaseNote: null,
      }),
      expect.objectContaining({
        type: 'published',
        pageTitle: 'Home',
        version: 1,
        releaseNote: null,
      }),
    ]);
    expect(
      (
        await app.inject({
          method: 'GET',
          url: '/cms/pages',
          headers: authorization(admin),
        })
      ).json(),
    ).toEqual(expect.arrayContaining([expect.objectContaining({ slug: 'home', draftVersion: 2 })]));
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/cms/pages/home/publish',
          headers: authorization(admin),
          payload: { note: 'Update title' },
        })
      ).json().published.version,
    ).toBe(2);

    const draftTranslations = cmsTranslationsResponseSchema.parse(
      (
        await app.inject({ method: 'GET', url: '/cms/translations', headers: authorization(admin) })
      ).json(),
    );
    expect(draftTranslations.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: 'page.home.title',
          pageSlug: 'home',
          sectionId: null,
          fieldPath: 'title',
          en: 'Markets',
          status: 'translated',
        }),
      ]),
    );

    const versions = await app.inject({
      method: 'GET',
      url: '/cms/pages/home/versions',
      headers: authorization(admin),
    });
    expect(pageVersionsResponseSchema.parse(versions.json()).map(({ version }) => version)).toEqual(
      [2, 1],
    );
    const rolledBack = await app.inject({
      method: 'POST',
      url: '/cms/pages/home/rollback',
      headers: authorization(admin),
      payload: { version: 1 },
    });
    expect(rolledBack.statusCode).toBe(200);
    expect(pageSchema.parse(rolledBack.json().published)).toMatchObject({
      version: 3,
      title: firstDraft.title,
    });
    expect(
      (await app.inject({ method: 'GET', url: '/cms/widgets', headers: authorization(admin) }))
        .statusCode,
    ).toBe(200);
    const translations = cmsTranslationsResponseSchema.parse(
      (
        await app.inject({ method: 'GET', url: '/cms/translations', headers: authorization(admin) })
      ).json(),
    );
    expect(translations.locale).toBe('en');
    expect(translations.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: 'page.home.title',
          pageSlug: 'home',
          sectionId: null,
          fieldPath: 'title',
          en: 'Home',
          status: 'translated',
        }),
      ]),
    );
    expect(
      (
        await app.inject({ method: 'GET', url: '/cms/navigation', headers: authorization(admin) })
      ).json(),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'home',
          path: '/',
          source: 'system',
          status: 'published',
          parameters: [],
          minimumVersion: '1.0.0',
          whereUsed: ['Main navigation'],
        }),
      ]),
    );
    expect(await activity()).toEqual([
      expect.objectContaining({
        type: 'rolled_back',
        pageTitle: 'Home',
        version: 3,
        actor: 'admin@example.org',
        releaseNote: 'Rollback to version 1',
      }),
      expect.objectContaining({
        type: 'published',
        pageTitle: 'Markets',
        version: 2,
        actorName: 'admin',
        releaseNote: 'Update title',
      }),
      expect.objectContaining({
        type: 'published',
        pageTitle: 'Home',
        version: 1,
        releaseNote: null,
      }),
    ]);
    expect((await app.inject({ method: 'GET', url: '/cms/activity' })).statusCode).toBe(401);
    expect(
      (
        await app.inject({ method: 'GET', url: '/cms/settings', headers: authorization(admin) })
      ).json(),
    ).toMatchObject({ environment: 'development', adminEmails: ['admin@example.org'] });
    expect(
      (
        await app.inject({
          method: 'GET',
          url: '/cms/pages/home/preview?source=published',
          headers: authorization(admin),
        })
      ).json(),
    ).toMatchObject({ source: 'published', content: { title: firstDraft.title } });
    expect(
      (await app.inject({ method: 'GET', url: '/cms/activity', headers: authorization(user) }))
        .statusCode,
    ).toBe(403);
    expect((await app.inject({ method: 'GET', url: '/cms/navigation' })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: 'GET', url: '/cms/navigation', headers: authorization(user) }))
        .statusCode,
    ).toBe(403);

    const custom = await app.inject({
      method: 'POST',
      url: '/cms/pages',
      headers: authorization(admin),
      payload: {
        ...firstDraft,
        slug: 'basics',
        kind: 'custom',
        title: { en: 'Basics', ar: 'الأساسيات' },
      },
    });
    expect(custom.statusCode).toBe(201);
    const updated = await app.inject({
      method: 'PUT',
      url: '/cms/pages/home/draft',
      headers: authorization(admin),
      payload: {
        ...firstDraft,
        sections: [
          {
            id: 'learn',
            widget: 'heroBanner',
            version: 1,
            props: { title: { en: 'Learn', ar: 'تعلم' }, ctaLabel: { en: 'Open', ar: 'فتح' } },
            data: null,
            actions: {
              onCtaPress: { type: 'navigate', route: { name: 'page', params: { slug: 'basics' } } },
            },
          },
        ],
      },
    });
    expect(updated.statusCode).toBe(200);
    const navigation = async () =>
      (
        await app.inject({ method: 'GET', url: '/cms/navigation', headers: authorization(admin) })
      ).json();
    expect(await navigation()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: '/page/basics',
          status: 'draft',
          whereUsed: ['Home · Learn'],
        }),
        expect.objectContaining({ path: '/page/:slug', whereUsed: ['Home · Learn'] }),
      ]),
    );
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/cms/pages/basics/publish',
          headers: authorization(admin),
          payload: {},
        })
      ).statusCode,
    ).toBe(200);
    expect(await navigation()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: '/page/basics',
          status: 'published',
          whereUsed: ['Home · Learn'],
        }),
      ]),
    );
  } finally {
    await app.close();
    await client.end();
    await container.stop();
  }
}, 120_000);

it('gives the demo account a synced watchlist but no CMS access', async () => {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const url = container.getConnectionUri();
  const client = postgres(url);
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: './drizzle' });
  await db.insert(stock).values({ symbol: 'AAPL', name: 'Apple', exchange: 'NASDAQ' });
  const app = await buildApp(
    loadConfig({
      DATABASE_URL: url,
      DEMO_AUTH_EMAIL: 'demo@example.com',
      DEMO_AUTH_PASSWORD: 'MiniTrade-Demo-2026',
      CMS_ADMIN_EMAILS: 'admin@example.org',
      LOG_LEVEL: 'silent',
    }),
    { now: Date.now },
  );
  try {
    const signIn = async (platform: 'web' | 'native') => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/demo',
        headers: { origin: 'http://localhost:5173' },
        payload: { platform, email: 'demo@example.com', password: 'MiniTrade-Demo-2026' },
      });
      expect(response.statusCode).toBe(200);
      return sessionResponseSchema.parse(response.json()).accessToken;
    };
    const web = { authorization: `Bearer ${await signIn('web')}` };
    const native = { authorization: `Bearer ${await signIn('native')}` };

    expect(
      (await app.inject({ method: 'PUT', url: '/watchlist/AAPL', headers: web })).statusCode,
    ).toBe(200);
    // The same account on another device sees the star.
    const listed = await app.inject({ method: 'GET', url: '/watchlist', headers: native });
    expect(listed.json()).toMatchObject({ items: [{ symbol: 'AAPL' }] });
    expect(await db.select().from(appUser)).toHaveLength(1);
    expect((await app.inject({ method: 'GET', url: '/cms/pages', headers: web })).statusCode).toBe(
      403,
    );
    expect(app.hasRoute({ method: 'POST', url: '/auth/local' })).toBe(false);
  } finally {
    await app.close();
    await client.end();
    await container.stop();
  }
}, 120000);
