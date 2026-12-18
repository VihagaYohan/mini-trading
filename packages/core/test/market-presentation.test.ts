import { describe, expect, it } from 'vitest';
import { chartPointsOf, filterMarketItems, quoteChangeOf, sortMarketItems } from '../src/market';

const item = (symbol: string, name: string, price: number, previousClose = 100) => ({
  stock: { symbol, name, exchange: 'NYSE', logoUrl: null },
  quote: {
    symbol,
    price,
    previousClose,
    open: previousClose,
    high: price,
    low: price,
    volume: 1,
    time: 1,
  },
  sparkline: [previousClose, price],
});

describe('market presentation helpers', () => {
  it('derives signed change and a stable flat direction', () => {
    expect(quoteChangeOf({ price: 105, previousClose: 100 })).toEqual({
      absolute: 5,
      ratio: 0.05,
      direction: 'up',
    });
    expect(quoteChangeOf({ price: 0, previousClose: 0 }).direction).toBe('flat');
  });

  it('filters by symbol or company name without mutating the source list', () => {
    const items = [item('AAPL', 'Apple Inc.', 105), item('MSFT', 'Microsoft', 95)];
    expect(filterMarketItems(items, ' apple ')).toHaveLength(1);
    expect(filterMarketItems(items, '')).toEqual(items);
    expect(items).toHaveLength(2);
  });

  it('sorts watchlisted stocks first, then applies the requested ordering', () => {
    const items = [item('MSFT', 'Microsoft', 95), item('AAPL', 'Apple Inc.', 105)];
    expect(sortMarketItems(items, 'price').map(({ stock }) => stock.symbol)).toEqual([
      'AAPL',
      'MSFT',
    ]);
    expect(
      sortMarketItems(items, 'watchlistFirst', new Set(['MSFT'])).map(({ stock }) => stock.symbol),
    ).toEqual(['MSFT', 'AAPL']);
  });

  it('maps candles to chart points using the closing price', () => {
    expect(chartPointsOf([{ time: 1, open: 2, high: 4, low: 1, close: 3, volume: 9 }])).toEqual([
      { time: 1, price: 3 },
    ]);
  });
});
