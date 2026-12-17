import { sql } from 'drizzle-orm';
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

export async function seedMarket(db: PostgresJsDatabase, seed: number) {
  const cutoff = startOfDay(REFERENCE_DAY);
  await db.transaction(async (tx) => {
    for (const options of SEED_STOCKS) {
      const { symbol, name, exchange, logoUrl } = options;
      const metadata = { name, exchange, logoUrl };
      const [row] = await tx
        .insert(stock)
        .values({ symbol, ...metadata })
        .onConflictDoUpdate({ target: stock.symbol, set: metadata })
        .returning({ id: stock.id });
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
