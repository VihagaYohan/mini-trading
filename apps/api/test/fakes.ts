import type { PriceFeed, PriceListener } from '../src/application/ports/price-feed';
import type { StockCatalog } from '../src/application/ports/stock-catalog';
import type { Quote } from '../src/domain/quote';

export const quoteOf = (symbol: string): Quote => ({
  symbol,
  price: 100,
  previousClose: 99,
  open: 99.5,
  high: 101,
  low: 98,
  volume: 1_000,
  time: 1,
});

export const catalogOf = (...symbols: string[]): StockCatalog => {
  const stocks = symbols.map((symbol) => ({
    symbol,
    name: `${symbol} Inc.`,
    exchange: 'NASDAQ',
    logoUrl: null,
  }));
  return {
    list: async () => stocks,
    find: async (symbol) => stocks.find((stock) => stock.symbol === symbol) ?? null,
  };
};

/** A feed that knows some symbols and is moved by the test. */
export class FakeFeed implements PriceFeed {
  readonly listeners = new Set<PriceListener>();
  private readonly known: string[];

  constructor(...known: string[]) {
    this.known = known;
  }

  quotes(symbols: readonly string[]) {
    return symbols.filter((symbol) => this.known.includes(symbol)).map(quoteOf);
  }

  subscribe(listener: PriceListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
