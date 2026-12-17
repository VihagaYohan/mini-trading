/** Prices are US dollars, times are epoch milliseconds. */
export interface Quote {
  symbol: string;
  price: number;
  previousClose: number;
  open: number;
  high: number;
  low: number;
  /** Shares traded since the day opened. */
  volume: number;
  time: number;
}

export type Tick = Pick<Quote, 'symbol' | 'price' | 'volume' | 'time'>;
