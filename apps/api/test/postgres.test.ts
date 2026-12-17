import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { count } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { expect, it } from 'vitest';
import { readClosedCandles } from '../src/adapters/out/postgres/history';
import { minute, hour, day, stock } from '../src/adapters/out/postgres/schema';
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
