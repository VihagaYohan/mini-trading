import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_STOCKS } from '../src/adapters/out/seed-stocks';
import { SimulatedPriceFeed } from '../src/adapters/out/simulated-price-feed';
import type { PriceListener } from '../src/application/ports/price-feed';
import { PriceModel, REFERENCE_DAY } from '../src/domain/price-model';
import type { Tick } from '../src/domain/quote';
import { DAY, HOUR, MINUTE, startOfDay } from '../src/domain/time';

const midnight = startOfDay(REFERENCE_DAY + 1);

beforeEach(() => vi.useFakeTimers({ now: midnight - 5 * MINUTE }));
afterEach(() => vi.useRealTimers());

const start = () => {
  const models = new Map(
    SEED_STOCKS.map((stock) => [stock.symbol, new PriceModel({ ...stock, seed: 42 })]),
  );
  const feed = new SimulatedPriceFeed(models, { now: () => Date.now() });
  const ticks: Tick[] = [];
  const listener = {
    onTicks: vi.fn<PriceListener['onTicks']>((batch) => void ticks.push(...batch)),
    onNewDay: vi.fn<PriceListener['onNewDay']>(),
  };
  const stop = feed.subscribe(listener);
  feed.start(500);
  return { models, feed, ticks, listener, stop };
};

describe('seed stocks', () => {
  it('are 20 different companies', () => {
    expect(SEED_STOCKS).toHaveLength(20);
    expect(new Set(SEED_STOCKS.map(({ symbol }) => symbol)).size).toBe(20);
  });
});

describe('simulated feed', () => {
  it('ticks when a price changes, and at least every 5 seconds', () => {
    const { ticks } = start();
    vi.advanceTimersByTime(MINUTE);
    for (const { symbol } of SEED_STOCKS) {
      const own = ticks.filter((tick) => tick.symbol === symbol);
      expect(own.length).toBeGreaterThanOrEqual(12);
      own.slice(1).forEach((tick, index) => {
        const previous = own[index] as Tick;
        expect(tick.time - previous.time).toBeLessThanOrEqual(5_000);
        expect(tick.volume).toBeGreaterThanOrEqual(previous.volume);
        if (tick.price === previous.price) expect(tick.time - previous.time).toBe(5_000);
      });
    }
  });

  it('quotes the price it just sent', () => {
    const { feed, ticks } = start();
    vi.advanceTimersByTime(500);
    expect(feed.quotes(['NOPE'])).toEqual([]);
    const tick = ticks.find(({ symbol }) => symbol === 'AAPL');
    expect(tick).toBeDefined();
    expect(feed.quotes(['AAPL', 'NOPE'])).toEqual([expect.objectContaining(tick)]);
  });

  it('corrects a reader whose quote was newer than the last tick', () => {
    vi.setSystemTime(midnight);
    const { feed, ticks } = start();
    vi.advanceTimersByTime(MINUTE);
    vi.advanceTimersByTime(250);
    feed.quotes(['KO']);
    const before = ticks.length;
    vi.advanceTimersByTime(250);
    expect(ticks.slice(before).map(({ symbol }) => symbol)).toContain('KO');
  });

  it('starts a new session at midnight, before the first tick of the day', () => {
    const { feed, listener, models } = start();
    const order: string[] = [];
    listener.onNewDay.mockImplementation(() => void order.push('new day'));
    listener.onTicks.mockImplementation(([tick]) => {
      if (tick && tick.time >= midnight) order.push('tick');
    });
    vi.advanceTimersByTime(6 * MINUTE);
    expect(order.slice(0, 2)).toEqual(['new day', 'tick']);
    expect(listener.onNewDay).toHaveBeenCalledOnce();
    const [quote] = feed.quotes(['AAPL']);
    expect(quote?.previousClose).toBe(models.get('AAPL')?.closeOf(REFERENCE_DAY));
    expect(quote?.open).toBe(models.get('AAPL')?.priceAt(midnight));
  });

  it('keeps a high and low that enclose every price and never retreat', () => {
    vi.setSystemTime(midnight);
    const { feed } = start();
    let high = 0;
    let low = Infinity;
    for (let step = 0; step < 600; step++) {
      vi.advanceTimersByTime(500);
      const [quote] = feed.quotes(['TSLA']);
      if (!quote) throw new Error('No quote');
      expect(quote.high).toBeGreaterThanOrEqual(Math.max(high, quote.price));
      expect(quote.low).toBeLessThanOrEqual(Math.min(low, quote.price));
      ({ high, low } = quote);
    }
  });

  it('includes the day so far after a restart, and covers the candles of today', () => {
    vi.setSystemTime(midnight + 15 * HOUR + 1_234);
    const { feed, models } = start();
    for (const { symbol } of SEED_STOCKS) {
      const [quote] = feed.quotes([symbol]);
      for (const interval of [5 * MINUTE, HOUR, 4 * HOUR, DAY]) {
        const candles = models.get(symbol)?.candles(midnight, Date.now(), interval) ?? [];
        expect(candles).not.toHaveLength(0);
        expect(quote?.high).toBeGreaterThanOrEqual(Math.max(...candles.map(({ high }) => high)));
        expect(quote?.low).toBeLessThanOrEqual(Math.min(...candles.map(({ low }) => low)));
      }
    }
  });

  it('is silent after stopping or unsubscribing', () => {
    const first = start();
    first.stop();
    const second = start();
    second.feed.stop();
    vi.advanceTimersByTime(MINUTE);
    expect([...first.ticks, ...second.ticks]).toEqual([]);
  });
});
