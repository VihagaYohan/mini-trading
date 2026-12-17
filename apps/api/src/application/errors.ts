export class StockNotFoundError extends Error {
  constructor(readonly symbol: string) {
    super(`No stock with symbol ${symbol}`);
    this.name = 'StockNotFoundError';
  }
}

export class UnauthenticatedError extends Error {}
export class WatchlistFullError extends Error {}
/** Something this API depends on does not answer. Trying again later can work. */
export class UnavailableError extends Error {}
