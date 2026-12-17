import type { Quote } from '../domain/quote';
import type { Stock } from '../domain/stock';
import { HOUR, MINUTE } from '../domain/time';
import type { CandleHistory } from './ports/candle-history';
import type { Clock } from './ports/clock';
import type { PriceFeed } from './ports/price-feed';
import type { StockCatalog } from './ports/stock-catalog';

export interface StockListEntry {
  stock: Stock;
  quote: Quote;
  /** Prices of the last 24 hours, oldest first. */
  sparkline: number[];
}

const SPARKLINE = { span: 24 * HOUR, interval: 30 * MINUTE };

export class ListStocks {
  constructor(
    private readonly catalog: StockCatalog,
    private readonly feed: PriceFeed,
    private readonly history: CandleHistory,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<StockListEntry[]> {
    const stocks = await this.catalog.list();
    const quotes = new Map(
      this.feed.quotes(stocks.map(({ symbol }) => symbol)).map((quote) => [quote.symbol, quote]),
    );
    const to = this.clock.now();
    const entries = await Promise.all(
      stocks.map(async (stock) => {
        const quote = quotes.get(stock.symbol);
        if (!quote) return null;
        const candles = await this.history.candles({
          symbol: stock.symbol,
          from: to - SPARKLINE.span,
          to,
          interval: SPARKLINE.interval,
        });
        return { stock, quote, sparkline: candles.map(({ close }) => close) };
      }),
    );
    // A stock without a price cannot be shown, and must not break the list.
    return entries.filter((entry) => entry !== null);
  }
}
