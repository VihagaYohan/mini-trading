import type { Quote } from '../domain/quote';
import type { Stock } from '../domain/stock';
import { StockNotFoundError } from './errors';
import type { PriceFeed } from './ports/price-feed';
import type { StockCatalog } from './ports/stock-catalog';

export class GetStock {
  constructor(
    private readonly catalog: StockCatalog,
    private readonly feed: PriceFeed,
  ) {}

  async execute(symbol: string): Promise<{ stock: Stock; quote: Quote }> {
    const stock = await this.catalog.find(symbol);
    const [quote] = this.feed.quotes([symbol]);
    if (!stock || !quote) throw new StockNotFoundError(symbol);
    return { stock, quote };
  }
}
