import type { Quote, StockListItem } from '@mini/contracts';

export interface PriceIndex {
  value: number;
  previousClose: number;
  /** One point per sparkline step, where every stock has that step. */
  sparkline: number[];
}

/**
 * The simulated market's index: price-weighted like the Dow (divisor 1), the sum of every stock's
 * price. `live` replaces a stock's snapshot quote when the socket has a newer one.
 */
export function priceIndexOf(
  items: readonly StockListItem[],
  live: readonly (Quote | undefined)[] = [],
): PriceIndex | undefined {
  if (!items.length) return undefined;
  let value = 0;
  let previousClose = 0;
  items.forEach((item, index) => {
    const quote = live[index] ?? item.quote;
    value += quote.price;
    previousClose += quote.previousClose;
  });
  const steps = Math.min(...items.map((item) => item.sparkline.length));
  const sparkline = Array.from({ length: steps }, (_, step) =>
    items.reduce((sum, item) => sum + item.sparkline[item.sparkline.length - steps + step]!, 0),
  );
  return { value, previousClose, sparkline };
}
