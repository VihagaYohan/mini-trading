export class StockNotFoundError extends Error {
  constructor(readonly symbol: string) {
    super(`No stock with symbol ${symbol}`);
    this.name = 'StockNotFoundError';
  }
}

export class UnauthenticatedError extends Error {}
export class ForbiddenError extends Error {}
export class PageNotFoundError extends Error {}
export class PageConflictError extends Error {}
export class WatchlistFullError extends Error {}
/** Something this API depends on does not answer. Trying again later can work. */
export class UnavailableError extends Error {}
