import { describe, expect, it, vi } from 'vitest';
import { SimulatedCandleHistory } from '../src/adapters/out/simulated-candle-history';
import { RANGES } from '../src/domain/candle';
import { PriceModel } from '../src/domain/price-model';
import { DAY, HOUR, MINUTE } from '../src/domain/time';

const options = {
  seed: 42,
  symbol: 'AAPL',
  referencePrice: 189.2,
  volatility: 0.26,
  drift: 0.12,
  averageVolume: 52_400_000,
};
const NOW = Date.UTC(2026, 11, 18, 23, 58, 12);

describe('simulated history', () => {
  it('gives the same candles with and without earlier answers', async () => {
    const model = new PriceModel(options);
    const history = new SimulatedCandleHistory(new Map([['AAPL', model]]));
    for (const { span, interval } of Object.values(RANGES)) {
      // Forward, over midnight, on a boundary, back in time, and after a long pause.
      for (const step of [0, 7_000, 3 * MINUTE, 2 * HOUR, -DAY, 40 * DAY]) {
        const to = NOW + step;
        const expected = new PriceModel(options).candles(to - span, to, interval);
        const query = { symbol: 'AAPL', from: to - span, to, interval };
        expect(await history.candles(query)).toEqual(expected);
      }
    }
    expect(await history.candles({ symbol: 'NOPE', from: 0, to: 1, interval: 1 })).toEqual([]);
  });

  it('computes only the candles that are new', async () => {
    const model = new PriceModel(options);
    const compute = vi.spyOn(model, 'candles');
    const history = new SimulatedCandleHistory(new Map([['AAPL', model]]));
    const ask = (to: number) =>
      history.candles({ symbol: 'AAPL', from: to - DAY, to, interval: 5 * MINUTE });
    await ask(NOW);
    await ask(NOW + 1_000);
    const start = Math.floor(NOW / (5 * MINUTE)) * 5 * MINUTE;
    expect(compute).toHaveBeenLastCalledWith(start, NOW + 1_000, 5 * MINUTE);
  });
});
