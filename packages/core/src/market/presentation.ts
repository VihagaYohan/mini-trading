import type { Candle, Quote, StockListItem } from '@mini/contracts';

export type PriceDirection = 'up' | 'down' | 'flat';
export type MarketSort = 'name' | 'price' | 'percentChange' | 'watchlistFirst';

export interface QuoteChange {
  absolute: number;
  ratio: number;
  direction: PriceDirection;
}

export function quoteChangeOf(quote: Pick<Quote, 'price' | 'previousClose'>): QuoteChange {
  const absolute = quote.price - quote.previousClose;
  const ratio = quote.previousClose === 0 ? 0 : absolute / quote.previousClose;
  return {
    absolute,
    ratio,
    direction: absolute > 0 ? 'up' : absolute < 0 ? 'down' : 'flat',
  };
}

export function filterMarketItems(items: readonly StockListItem[], query: string) {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [...items];
  return items.filter(({ stock }) =>
    `${stock.symbol} ${stock.name}`.toLocaleLowerCase().includes(normalized),
  );
}

export function sortMarketItems(
  items: readonly StockListItem[],
  sort: MarketSort,
  watchlist: ReadonlySet<string> = new Set(),
) {
  return [...items].sort((a, b) => {
    if (sort === 'watchlistFirst') {
      const savedDifference =
        Number(watchlist.has(b.stock.symbol)) - Number(watchlist.has(a.stock.symbol));
      if (savedDifference) return savedDifference;
    }
    if (sort === 'price') return b.quote.price - a.quote.price;
    if (sort === 'percentChange') {
      return quoteChangeOf(b.quote).ratio - quoteChangeOf(a.quote).ratio;
    }
    return a.stock.name.localeCompare(b.stock.name) || a.stock.symbol.localeCompare(b.stock.symbol);
  });
}

export function chartPointsOf(candles: readonly Candle[]) {
  return candles.map(({ time, close }) => ({ time, price: close }));
}
