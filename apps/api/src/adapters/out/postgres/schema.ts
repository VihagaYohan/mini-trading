import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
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

/**
 * One row per issued pair. All pairs that follow from one sign-in form a family. A replaced pair
 * stays until it expires, because seeing it again later means that it was copied.
 */
export const refreshToken = pgTable(
  'refresh_token',
  {
    refreshHash: text('refresh_hash').primaryKey(),
    accessHash: text('access_hash').notNull().unique(),
    userId: uuid('user_id')
      .notNull()
      .references(() => appUser.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').notNull(),
    platform: text({ enum: ['web', 'native'] }).notNull(),
    accessExpiresAt: bigint('access_expires_at', { mode: 'number' }).notNull(),
    refreshExpiresAt: bigint('refresh_expires_at', { mode: 'number' }).notNull(),
    /** The whole family ends here, however often it is renewed. */
    familyExpiresAt: bigint('family_expires_at', { mode: 'number' }).notNull(),
    replacedAt: bigint('replaced_at', { mode: 'number' }),
  },
  (t) => [index('refresh_token_user').on(t.userId), index('refresh_token_family').on(t.familyId)],
);

export const cmsPage = pgTable('page', {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  kind: text({ enum: ['home', 'stockDetail', 'custom'] }).notNull(),
  titleEn: text('title_en').notNull(),
  titleAr: text('title_ar').notNull(),
  draftContent: jsonb('draft_content').notNull(),
  draftUpdatedAt: bigint('draft_updated_at', { mode: 'number' }).notNull(),
  draftUpdatedBy: uuid('draft_updated_by')
    .notNull()
    .references(() => appUser.id),
  draftVersion: integer('draft_version').notNull().default(1),
  publishedVersion: integer('published_version'),
});

export const cmsPageVersion = pgTable(
  'page_version',
  {
    pageId: uuid('page_id')
      .notNull()
      .references(() => cmsPage.id, { onDelete: 'cascade' }),
    version: integer().notNull(),
    content: jsonb().notNull(),
    status: text({ enum: ['published', 'archived'] }).notNull(),
    note: text(),
    releaseOperation: text('release_operation', { enum: ['publish', 'rollback'] }),
    publishedBy: uuid('published_by')
      .notNull()
      .references(() => appUser.id),
    publishedAt: bigint('published_at', { mode: 'number' }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.version] }),
    index('page_version_page_status').on(t.pageId, t.status),
    index('page_version_activity_order').on(t.publishedAt.desc(), t.version.desc(), t.pageId),
    check('page_version_release_operation', sql`${t.releaseOperation} IN ('publish', 'rollback')`),
  ],
);
