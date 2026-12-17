import type { CandleHistory, CandleQuery } from '../../application/ports/candle-history';
import type { Candle } from '../../domain/candle';
import type { PriceModel } from '../../domain/price-model';

/** History computed on demand from the model that also makes the live prices. */
export class SimulatedCandleHistory implements CandleHistory {
  constructor(private readonly models: ReadonlyMap<string, PriceModel>) {}

  async candles({ symbol, from, to, interval }: CandleQuery): Promise<Candle[]> {
    return this.models.get(symbol)?.candles(from, to, interval) ?? [];
  }
}
