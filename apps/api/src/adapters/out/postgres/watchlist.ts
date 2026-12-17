import { and, desc, eq, inArray } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import {
  StockNotFoundError,
  UnauthenticatedError,
  WatchlistFullError,
} from '../../../application/errors';
import type { Star, WatchlistStore } from '../../../application/ports/watchlist';
import { appUser, stock, watchlistItem as item } from './schema';

async function read(db: PostgresJsDatabase, owner: string) {
  return db
    .select({ symbol: stock.symbol, addedAt: item.addedAt })
    .from(item)
    .innerJoin(stock, eq(stock.id, item.stockId))
    .where(eq(item.userId, owner))
    .orderBy(desc(item.addedAt), stock.symbol);
}

async function resolveStocks(db: PostgresJsDatabase, symbols: string[]) {
  const rows = await db
    .select({ id: stock.id, symbol: stock.symbol })
    .from(stock)
    .where(inArray(stock.symbol, symbols));
  const ids = new Map(rows.map((row) => [row.symbol, row.id]));
  return (symbol: string) => {
    const id = ids.get(symbol);
    if (id === undefined) throw new StockNotFoundError(symbol);
    return id;
  };
}

export class PostgresWatchlist implements WatchlistStore {
  constructor(private readonly db: PostgresJsDatabase) {}
  list(owner: string) {
    return read(this.db, owner);
  }

  // Lock even an empty watchlist before reading membership or checking capacity.
  private change<T>(owner: string, apply: (tx: PostgresJsDatabase) => Promise<T>) {
    return this.db.transaction(async (tx) => {
      const [account] = await tx
        .select({ id: appUser.id })
        .from(appUser)
        .where(eq(appUser.id, owner))
        .for('update');
      if (!account) throw new UnauthenticatedError();
      return apply(tx);
    });
  }

  insert(owner: string, stars: Star[], limit: number) {
    return this.change(owner, async (tx) => {
      const current = await read(tx, owner);
      const seen = new Set(current.map((row) => row.symbol));
      const missing = stars.filter((row) => !seen.has(row.symbol));
      if (!missing.length) return { items: current, added: 0 };
      const idFor = await resolveStocks(
        tx,
        missing.map((row) => row.symbol),
      );
      const rows = missing.map(({ symbol, addedAt }) => ({
        userId: owner,
        stockId: idFor(symbol),
        addedAt,
      }));
      if (current.length + rows.length > limit) throw new WatchlistFullError();
      await tx.insert(item).values(rows);
      return { items: await read(tx, owner), added: rows.length };
    });
  }

  remove(owner: string, symbol: string) {
    return this.change(owner, async (tx) => {
      const idFor = await resolveStocks(tx, [symbol]);
      await tx.delete(item).where(and(eq(item.userId, owner), eq(item.stockId, idFor(symbol))));
      return read(tx, owner);
    });
  }
}
