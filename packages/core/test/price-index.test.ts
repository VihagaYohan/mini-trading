import { describe, expect, it } from 'vitest';

import { priceIndexOf } from '../src/market/price-index';

const item = (symbol: string, price: number, previousClose: number, sparkline: number[]) =>
  ({
    stock: { symbol, name: symbol, exchange: 'NASDAQ', logoUrl: null },
    quote: { symbol, price, previousClose, open: 0, high: 0, low: 0, volume: 0, time: 0 },
    sparkline,
  }) as const;

describe('priceIndexOf', () => {
  it('sums prices, prefers live quotes and aligns sparklines to the latest steps', () => {
    const items = [item('A', 100, 90, [1, 2, 3]), item('B', 50, 55, [10, 20])];
    const live = [undefined, { ...items[1]!.quote, price: 60 }];
    expect(priceIndexOf(items, live)).toEqual({
      value: 160,
      previousClose: 145,
      sparkline: [12, 23],
    });
  });

  it('has no index without stocks', () => {
    expect(priceIndexOf([])).toBeUndefined();
  });
});
