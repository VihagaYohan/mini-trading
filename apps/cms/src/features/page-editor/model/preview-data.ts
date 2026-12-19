import { ROUTE_SYMBOL, type DataSource } from '@mini/contracts';

export const sampleStocks = [
  { symbol: 'AAPL', name: 'Apple', price: 189.2, change: 1.2, saved: true },
  { symbol: 'MSFT', name: 'Microsoft', price: 415.32, change: -0.84, saved: true },
  { symbol: 'NVDA', name: 'NVIDIA', price: 135.74, change: 3.68, saved: false },
  { symbol: 'AMZN', name: 'Amazon', price: 181.24, change: -0.36, saved: false },
];

export function sampleStocksFor(data: DataSource) {
  switch (data.source) {
    case 'topMovers':
      return sampleStocks
        .filter(
          (stock) =>
            !data.params.direction ||
            (data.params.direction === 'gainers' ? stock.change > 0 : stock.change < 0),
        )
        .sort((a, b) =>
          data.params.direction === 'losers' ? a.change - b.change : b.change - a.change,
        )
        .slice(0, data.params.limit);
    case 'watchlist':
      return sampleStocks.filter((stock) => stock.saved).slice(0, data.params.limit);
    case 'featuredStocks':
      return data.params.symbols.flatMap((symbol) =>
        sampleStocks.filter((stock) => stock.symbol === symbol),
      );
    case 'stockQuote':
    case 'stockHistory':
      return sampleStocks.filter(
        (stock) =>
          stock.symbol === (data.params.symbol === ROUTE_SYMBOL ? 'AAPL' : data.params.symbol),
      );
    default:
      return [];
  }
}
