import type { Quote, Tick } from '../domain/quote';
import type { PriceFeed } from './ports/price-feed';

export interface QuoteStreamListener {
  onSnapshot(quotes: readonly Quote[]): void;
  onTicks(ticks: readonly Tick[]): void;
}

export interface QuoteStream {
  /** Sends a snapshot of the known symbols first. Returns the symbols that do not exist. */
  subscribe(symbols: readonly string[]): { unknown: string[] };
  unsubscribe(symbols: readonly string[]): void;
  close(): void;
}

/** Live quotes for one client, limited to the symbols it asked for. */
export class StreamQuotes {
  constructor(private readonly feed: PriceFeed) {}

  open(listener: QuoteStreamListener): QuoteStream {
    const subscribed = new Set<string>();
    const stop = this.feed.subscribe({
      onTicks: (ticks) => {
        const wanted = ticks.filter(({ symbol }) => subscribed.has(symbol));
        if (wanted.length) listener.onTicks(wanted);
      },
      onNewDay: () => {
        if (subscribed.size) listener.onSnapshot(this.feed.quotes([...subscribed]));
      },
    });

    return {
      subscribe: (symbols) => {
        const requested = [...new Set(symbols)];
        const quotes = this.feed.quotes(requested);
        const known = new Set(quotes.map(({ symbol }) => symbol));
        for (const symbol of known) subscribed.add(symbol);
        if (quotes.length) listener.onSnapshot(quotes);
        return { unknown: requested.filter((symbol) => !known.has(symbol)) };
      },
      unsubscribe: (symbols) => {
        for (const symbol of symbols) subscribed.delete(symbol);
      },
      close: stop,
    };
  }
}
