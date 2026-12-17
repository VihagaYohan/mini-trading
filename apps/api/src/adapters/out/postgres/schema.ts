import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  doublePrecision,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const stock = pgTable('stock', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  symbol: text().notNull().unique(),
  name: text().notNull(),
  exchange: text().notNull(),
  logoUrl: text('logo_url'),
});

function candleTable(name: string, seconds: number) {
  return pgTable(
    name,
    {
      stockId: integer('stock_id')
        .notNull()
        .references(() => stock.id),
      bucketStart: timestamp('bucket_start', { withTimezone: true }).notNull(),
      open: doublePrecision().notNull(),
      high: doublePrecision().notNull(),
      low: doublePrecision().notNull(),
      close: doublePrecision().notNull(),
      volume: bigint({ mode: 'number' }).notNull(),
    },
    (t) => [
      primaryKey({ columns: [t.stockId, t.bucketStart] }),
      check(
        name + '_bucket',
        sql`mod(extract(epoch from ${t.bucketStart}), ${sql.raw(String(seconds))}) = 0`,
      ),
      check(
        name + '_values',
        sql`${t.volume} >= 0 AND ${t.low} > 0 AND ${t.low} <= least(${t.open}, ${t.close}) AND ${t.high} >= greatest(${t.open}, ${t.close}) AND ${t.high} < 'Infinity'::float8`,
      ),
    ],
  );
}

export const minute = candleTable('candle_1m', 60);
export const hour = candleTable('candle_1h', 3600);
export const day = candleTable('candle_1d', 86400);

export const appUser = pgTable('app_user', {
  id: uuid().primaryKey().defaultRandom(),
  googleSubject: text('google_subject').unique(),
  email: text(),
  name: text(),
  pictureUrl: text('picture_url'),
});

export const watchlistItem = pgTable(
  'watchlist_item',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => appUser.id, { onDelete: 'cascade' }),
    stockId: integer('stock_id')
      .notNull()
      .references(() => stock.id),
    addedAt: bigint('added_at', { mode: 'number' }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.stockId] }),
    check('watchlist_time', sql`${t.addedAt} between 0 and 9007199254740991`),
  ],
);

export const refreshToken = pgTable('refresh_token', {
  refreshHash: text('refresh_hash').primaryKey(),
  accessHash: text('access_hash').notNull().unique(),
  userId: uuid('user_id')
    .notNull()
    .references(() => appUser.id, { onDelete: 'cascade' }),
  platform: text({ enum: ['web', 'native'] }).notNull(),
  accessExpiresAt: bigint('access_expires_at', { mode: 'number' }).notNull(),
  refreshExpiresAt: bigint('refresh_expires_at', { mode: 'number' }).notNull(),
});
