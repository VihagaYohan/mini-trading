import type { CandleHistory, CandleQuery } from '../../application/ports/candle-history';
import type { Candle } from '../../domain/candle';
import type { PriceModel } from '../../domain/price-model';

/**
 * History computed from the model that also makes the live prices. Finished candles never change,
 * so the last answer per symbol and interval is kept and only its newest candles are computed.
 */
export class SimulatedCandleHistory implements CandleHistory {
  private readonly finished = new Map<string, readonly Candle[]>();

  constructor(private readonly models: ReadonlyMap<string, PriceModel>) {}

  async candles({ symbol, from, to, interval }: CandleQuery): Promise<Candle[]> {
    const model = this.models.get(symbol);
    if (!model) return [];
    const key = `${symbol}:${interval}`;
    const start = Math.floor(from / interval) * interval;
    const known = this.finished.get(key) ?? [];
    const covered = known[0] && known[0].time <= start;
    const reused = covered
      ? known.filter(({ time }) => time >= start && time + interval <= to)
      : [];
    const last = reused.at(-1);
    const fresh = model.candles(last ? last.time + interval : from, to, interval);
    const result = [...reused, ...fresh];
    this.finished.set(
      key,
      result.filter(({ time }) => time + interval <= to),
    );
    return result;
  }
}
