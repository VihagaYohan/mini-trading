import type { Stock } from '../../domain/stock';

export interface StockCatalog {
  list(): Promise<Stock[]>;
  find(symbol: string): Promise<Stock | null>;
}
