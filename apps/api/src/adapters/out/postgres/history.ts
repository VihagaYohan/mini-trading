import { and, eq, gte, lt } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { Candle } from '../../../domain/candle';
import { minute, hour, day, stock } from './schema';

const tables = { '1m': minute, '1h': hour, '1d': day };

// Stored buckets only, with a half-open range. No interpolation or forming candle.
export async function readClosedCandles(
  db: PostgresJsDatabase,
  symbol: string,
  resolution: keyof typeof tables,
  from: number,
  to: number,
): Promise<Candle[]> {
  const table = tables[resolution];
  const { bucketStart, open, high, low, close, volume } = table;
  const rows = await db
    .select({ bucketStart, open, high, low, close, volume })
    .from(table)
    .innerJoin(stock, eq(stock.id, table.stockId))
    .where(
      and(
        eq(stock.symbol, symbol),
        gte(bucketStart, new Date(from)),
        lt(bucketStart, new Date(to)),
      ),
    )
    .orderBy(bucketStart);
  return rows.map(({ bucketStart, ...values }) => ({ time: bucketStart.getTime(), ...values }));
}
