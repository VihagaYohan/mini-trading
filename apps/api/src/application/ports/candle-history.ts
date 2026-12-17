import type { Candle } from '../../domain/candle';

export interface CandleQuery {
  symbol: string;
  from: number;
  to: number;
  /** Time covered by one candle. */
  interval: number;
}

export interface CandleHistory {
  /** Oldest first. The last candle may still be forming. Empty when there is no data. */
  candles(query: CandleQuery): Promise<Candle[]>;
}
