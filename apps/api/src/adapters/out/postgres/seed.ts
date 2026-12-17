import { eq, sql } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { PriceModel, REFERENCE_DAY } from '../../../domain/price-model';
import { DAY, HOUR, MINUTE, startOfDay } from '../../../domain/time';
import { SEED_STOCKS } from '../seed-stocks';
import { day, hour, minute, stock } from './schema';

const windows = [
  [minute, MINUTE, DAY],
  [hour, HOUR, 30 * DAY],
  [day, DAY, 5 * 365 * DAY],
] as const;

/** Watchlists refer to these rows. Runs with every migration, so a new stock can be starred. */
export async function seedStocks(db: PostgresJsDatabase) {
  for (const { symbol, name, exchange, logoUrl } of SEED_STOCKS) {
    const metadata = { name, exchange, logoUrl };
    await db
      .insert(stock)
      .values({ symbol, ...metadata })
      .onConflictDoUpdate({ target: stock.symbol, set: metadata });
  }
}

export async function seedMarket(db: PostgresJsDatabase, seed: number) {
  const cutoff = startOfDay(REFERENCE_DAY);
  await db.transaction(async (tx) => {
    await seedStocks(tx);
    for (const options of SEED_STOCKS) {
      const { symbol } = options;
      const [row] = await tx.select({ id: stock.id }).from(stock).where(eq(stock.symbol, symbol));
      if (!row) throw new Error(`Missing stock after upsert: ${symbol}`);

      const model = new PriceModel({ ...options, seed });
      for (const [table, interval, span] of windows) {
        // PriceModel includes a forming candle at the inclusive upper bound.
        const closed = model.candles(cutoff - span, cutoff, interval).slice(0, -1);
        for (let i = 0; i < closed.length; i += 500) {
          const values = closed.slice(i, i + 500).map(({ time, ...prices }) => ({
            stockId: row.id,
            bucketStart: new Date(time),
            ...prices,
          }));
          await tx
            .insert(table)
            .values(values)
            .onConflictDoUpdate({
              target: [table.stockId, table.bucketStart],
              set: {
                open: sql`excluded.open`,
                high: sql`excluded.high`,
                low: sql`excluded.low`,
                close: sql`excluded.close`,
                volume: sql`excluded.volume`,
              },
            });
        }
      }
    }
  });
}
