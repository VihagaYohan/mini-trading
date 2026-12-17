import { describe, expect, it } from 'vitest';
import { RANGES, type Range } from '../src/domain/candle';
import { FIRST_DAY, PriceModel, REFERENCE_DAY } from '../src/domain/price-model';
import { gaussian, hash } from '../src/domain/random';
import { DAY, HOUR, MINUTE, startOfDay } from '../src/domain/time';

const options = {
  seed: 42,
  symbol: 'AAPL',
  referencePrice: 189.2,
  volatility: 0.26,
  drift: 0.12,
  averageVolume: 52_400_000,
};
const model = new PriceModel(options);
const NOW = Date.UTC(2026, 11, 18, 13, 37, 12, 345);

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const deviation = (values: number[]) => {
  const average = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - average) ** 2)));
};
const returnsOf = (prices: number[]) =>
  prices.slice(1).map((price, index) => Math.log(price / (prices[index] ?? price)));

describe('random numbers', () => {
  it('are normally distributed and not related to their neighbours', () => {
    const values = Array.from({ length: 20_000 }, (_, index) => gaussian(hash(42, index)));
    expect(Math.abs(mean(values))).toBeLessThan(0.03);
    expect(Math.abs(deviation(values) - 1)).toBeLessThan(0.03);
    const products = values.slice(1).map((value, index) => value * (values[index] ?? 0));
    expect(Math.abs(mean(products))).toBeLessThan(0.03);
  });
});

describe('price', () => {
  it('depends only on the seed, the symbol and the time', () => {
    const restarted = new PriceModel(options);
    restarted.priceAt(NOW + 400 * DAY); // asking for other times first changes nothing
    expect(restarted.priceAt(NOW)).toBe(model.priceAt(NOW));
    for (const other of [{ seed: 7 }, { symbol: 'MSFT' }]) {
      expect(new PriceModel({ ...options, ...other }).priceAt(NOW)).not.toBe(model.priceAt(NOW));
    }
  });

  it('opens at the price in the design on the reference day', () => {
    expect(model.priceAt(startOfDay(REFERENCE_DAY))).toBe(189.2);
  });

  it('moves about as much as its volatility, per day and within a day', () => {
    const days = Array.from({ length: 2_000 }, (_, index) =>
      model.priceAt(startOfDay(FIRST_DAY + index)),
    );
    expect(Math.abs(deviation(returnsOf(days)) * Math.sqrt(365) - 0.26)).toBeLessThan(0.02);

    const halfHours = Array.from({ length: 48 * 60 }, (_, index) =>
      model.priceAt(startOfDay(REFERENCE_DAY) + index * 30 * MINUTE),
    );
    const yearly = deviation(returnsOf(halfHours)) * Math.sqrt(365 * 48);
    expect(Math.abs(yearly - 0.26)).toBeLessThan(0.03);
  });

  it('has no jumps while the day runs, and reaches the close', () => {
    const start = startOfDay(REFERENCE_DAY);
    const seconds = Array.from({ length: 24 * 3_600 }, (_, index) =>
      model.priceAt(start + index * 1_000),
    );
    const largest = returnsOf(seconds).reduce((max, value) => Math.max(max, Math.abs(value)), 0);
    expect(largest).toBeLessThan(0.001);
    expect(Math.abs((seconds.at(-1) ?? 0) - model.closeOf(REFERENCE_DAY))).toBeLessThan(0.1);
  });

  it('is never zero or negative', () => {
    const penny = new PriceModel({ ...options, referencePrice: 0.02, volatility: 2 });
    for (let day = FIRST_DAY; day < REFERENCE_DAY; day += 50) {
      expect(penny.priceAt(startOfDay(day))).toBeGreaterThanOrEqual(0.01);
    }
  });

  it('does not exist before the first day', () => {
    expect(() => model.priceAt(startOfDay(FIRST_DAY) - 1)).toThrow(RangeError);
  });
});

describe('volume', () => {
  it('only grows during a day and is near the average at the end', () => {
    for (let day = REFERENCE_DAY; day < REFERENCE_DAY + 20; day++) {
      const volumes = Array.from({ length: 24 * 60 }, (_, index) =>
        model.volumeAt(startOfDay(day) + index * MINUTE),
      );
      expect(volumes[0]).toBe(0);
      expect(volumes).toEqual([...volumes].sort((a, b) => a - b));
      const ratio = (volumes.at(-1) ?? 0) / options.averageVolume;
      expect(ratio).toBeGreaterThan(0.3);
      expect(ratio).toBeLessThan(3);
    }
  });
});

describe('candles', () => {
  const candlesOf = (range: Range, now = NOW) =>
    model.candles(now - RANGES[range].span, now, RANGES[range].interval);

  it.each([
    ['1D', 288],
    ['1W', 168],
    ['1M', 180],
    ['1Y', 365],
    ['5Y', 260],
  ] as const)('%s has about %i candles, evenly spaced, up to the live price', (range, count) => {
    const candles = candlesOf(range);
    const { interval, span } = RANGES[range];
    expect(candles.length).toBeGreaterThanOrEqual(count);
    expect(candles.length).toBeLessThanOrEqual(count + 2);
    expect(candles[0]?.time).toBeLessThanOrEqual(NOW - span);
    candles.forEach(({ time }, index) => {
      expect(time).toBe((candles[0]?.time ?? 0) + index * interval);
    });
    expect(candles.at(-1)?.close).toBe(model.priceAt(NOW));
  });

  it('have a high and low that enclose the open and close', () => {
    for (const range of Object.keys(RANGES) as Range[]) {
      for (const { open, high, low, close, volume } of candlesOf(range)) {
        expect(high).toBeGreaterThanOrEqual(Math.max(open, close));
        expect(low).toBeLessThanOrEqual(Math.min(open, close));
        expect(volume).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('never lose a high or low while they form', () => {
    for (const { interval } of Object.values(RANGES)) {
      const start = Math.floor(NOW / interval) * interval;
      let [high, low] = [0, Infinity];
      const samples = Array.from(
        { length: 200 },
        (_, index) => start + ((index + 1) * interval) / 200,
      );
      for (const now of samples) {
        // Only the live price itself may come and go between two samples.
        const [candle] = model.candles(start, now, interval);
        const { high: newHigh = 0, low: newLow = Infinity, close = 0 } = candle ?? {};
        expect(newHigh).toBeGreaterThanOrEqual(high);
        expect(newLow).toBeLessThanOrEqual(low);
        if (newHigh > close) high = newHigh;
        if (newLow < close) low = newLow;
      }
    }
  });

  it('join each other, with a small gap only at midnight', () => {
    const candles = candlesOf('1W');
    candles.slice(1).forEach((candle, index) => {
      const previous = candles[index];
      if (candle.time % DAY !== 0) expect(candle.open).toBe(previous?.close);
      else expect(previous?.close).toBe(model.closeOf(candle.time / DAY - 1));
    });
  });

  it('add up: the hours of a day trade the volume of the day', () => {
    const start = startOfDay(REFERENCE_DAY);
    const hours = model.candles(start, start + DAY, HOUR).slice(0, 24);
    const [day] = model.candles(start, start + DAY, DAY);
    expect(hours.reduce((sum, { volume }) => sum + volume, 0)).toBe(day?.volume);
    expect(day?.open).toBe(hours[0]?.open);
    expect(day?.close).toBe(hours.at(-1)?.close);
  });

  it('end at the live price even at midnight, when a new candle starts', () => {
    const midnight = startOfDay(REFERENCE_DAY + 1);
    const price = model.priceAt(midnight);
    expect(candlesOf('1D', midnight).at(-1)).toEqual({
      time: midnight,
      open: price,
      high: price,
      low: price,
      close: price,
      volume: 0,
    });
  });

  it('start at the first day when asked for more', () => {
    const start = startOfDay(FIRST_DAY);
    const candles = model.candles(start - 10 * DAY, start + 2 * DAY - 1, DAY);
    expect(candles.map(({ time }) => time)).toEqual([start, start + DAY]);
  });
});
