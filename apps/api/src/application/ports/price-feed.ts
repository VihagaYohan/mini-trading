import type { Quote, Tick } from '../../domain/quote';

export interface PriceListener {
  onTicks(ticks: readonly Tick[]): void;
  /** Open, previous close and the rest changed for every stock. */
  onNewDay(): void;
}

export interface PriceFeed {
  /** Current quotes. Symbols the feed does not know are left out. */
  quotes(symbols: readonly string[]): Quote[];
  /** Returns a function that stops the listener. */
  subscribe(listener: PriceListener): () => void;
}
