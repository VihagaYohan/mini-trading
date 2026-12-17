import { DAY, HOUR, MINUTE } from './time';

export interface Candle {
  /** Start of the interval. */
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** How far back a chart goes, and how much time one candle covers: 170 to 370 candles each. */
export const RANGES = {
  '1D': { span: DAY, interval: 5 * MINUTE },
  '1W': { span: 7 * DAY, interval: HOUR },
  '1M': { span: 30 * DAY, interval: 4 * HOUR },
  '1Y': { span: 365 * DAY, interval: DAY },
  '5Y': { span: 5 * 365 * DAY, interval: 7 * DAY },
} as const;
export type Range = keyof typeof RANGES;
