import type { StockCatalog } from '../../application/ports/stock-catalog';
import type { Stock } from '../../domain/stock';

export class InMemoryStockCatalog implements StockCatalog {
  private readonly stocks: Map<string, Stock>;

  constructor(stocks: readonly Stock[]) {
    this.stocks = new Map(
      stocks.map(({ symbol, name, exchange, logoUrl }) => [
        symbol,
        { symbol, name, exchange, logoUrl },
      ]),
    );
  }

  async list(): Promise<Stock[]> {
    return [...this.stocks.values()];
  }

  async find(symbol: string): Promise<Stock | null> {
    return this.stocks.get(symbol) ?? null;
  }
}
