import type { DataSource, StockListItem } from '@mini/contracts';

import { quoteChangeOf } from '../market/presentation';

export type MoversDirection = 'gainers' | 'losers';

const DEFAULT_LIMIT = 5;

/**
 * The stocks a section shows, in order, from the one market list every section shares. Sections
 * never fetch on their own, so two lists on a page cost one request.
 */
export function selectSectionStocks(
  source: DataSource | null,
  items: readonly StockListItem[],
  saved: ReadonlySet<string>,
  direction?: MoversDirection,
): StockListItem[] {
  if (!source) return items.slice(0, DEFAULT_LIMIT);
  switch (source.source) {
    case 'watchlist':
      return items.filter((item) => saved.has(item.stock.symbol)).slice(0, source.params.limit);
    case 'topMovers':
      return movers(items, direction ?? source.params.direction, source.params.limit);
    case 'featuredStocks': {
      const bySymbol = new Map(items.map((item) => [item.stock.symbol, item]));
      // In the order the editor chose, and without symbols the market does not have.
      return source.params.symbols.flatMap((symbol) => bySymbol.get(symbol) ?? []);
    }
    default:
      return items.slice(0, DEFAULT_LIMIT);
  }
}

/** The biggest moves first. Without a direction, both ways, by size. */
function movers(items: readonly StockListItem[], direction?: MoversDirection, limit?: number) {
  const wanted = direction && (direction === 'gainers' ? 'up' : 'down');
  const size = (ratio: number) =>
    direction === 'gainers' ? ratio : direction === 'losers' ? -ratio : Math.abs(ratio);
  return items
    .map((item) => ({ item, change: quoteChangeOf(item.quote) }))
    .filter(({ change }) => (wanted ? change.direction === wanted : change.direction !== 'flat'))
    .sort((a, b) => size(b.change.ratio) - size(a.change.ratio))
    .slice(0, limit ?? DEFAULT_LIMIT)
    .map(({ item }) => item);
}
