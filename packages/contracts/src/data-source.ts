import { z } from 'zod';
import { rangeSchema } from './market';
import { symbolSchema } from './primitives';

/** On the stock detail page: the stock being shown. */
export const ROUTE_SYMBOL = '$route.symbol';

const symbolOrRoute = z.union([z.literal(ROUTE_SYMBOL), symbolSchema]);
const limit = z.int().min(1).max(20);

/**
 * What a section asks the API for. The CMS picks from this list and cannot invent a source.
 * Pages carry the question, never the live data.
 */
const source = <N extends string, P extends z.core.$ZodShape>(name: N, params: P) =>
  z.object({ source: z.literal(name), params: z.object(params) });

export const stockQuoteSource = source('stockQuote', { symbol: symbolOrRoute });
export const stockHistorySource = source('stockHistory', {
  symbol: symbolOrRoute,
  range: rangeSchema,
});
export const topMoversSource = source('topMovers', {
  limit,
  /** Both when omitted. */
  direction: z.enum(['gainers', 'losers']).optional(),
});
export const marketSummarySource = source('marketSummary', {});
export const featuredStocksSource = source('featuredStocks', {
  symbols: z.array(symbolSchema).min(1).max(20),
});
export const watchlistSource = source('watchlist', { limit });

export const dataSourceSchema = z.discriminatedUnion('source', [
  stockQuoteSource,
  stockHistorySource,
  topMoversSource,
  marketSummarySource,
  featuredStocksSource,
  watchlistSource,
]);
export type DataSource = z.infer<typeof dataSourceSchema>;
