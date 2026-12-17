import type { Clock } from './ports/clock';
import type { Star, WatchlistStore } from './ports/watchlist';

export class Watchlist {
  constructor(
    private readonly store: WatchlistStore,
    private readonly clock: Clock,
    private readonly limit: number,
  ) {}
  list(owner: string) {
    return this.store.list(owner);
  }
  async add(owner: string, symbol: string) {
    const { items } = await this.store.insert(
      owner,
      [{ symbol, addedAt: this.clock.now() }],
      this.limit,
    );
    return items;
  }
  remove(owner: string, symbol: string) {
    return this.store.remove(owner, symbol);
  }
  merge(owner: string, guest: Star[]) {
    const unique = new Map<string, Star>();
    const now = this.clock.now();
    for (const { symbol, addedAt } of guest) {
      // A device clock can be ahead, which would keep the star on top of the list for good.
      const star = { symbol, addedAt: Math.min(addedAt, now) };
      const previous = unique.get(star.symbol);
      if (!previous || star.addedAt < previous.addedAt) unique.set(star.symbol, star);
    }
    return this.store.insert(owner, [...unique.values()], this.limit);
  }
}
