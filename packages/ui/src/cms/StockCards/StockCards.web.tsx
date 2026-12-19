import { Fragment } from 'react';
import { Stack } from '../../primitives/Stack';
import { SectionHeader } from '../SectionHeader';
import { SectionMessage } from '../states';
import { StockCardSkeleton } from './StockCard';
import { STOCK_CARD_WIDTH, type StockCardsProps } from './StockCards.types';

const GRID = {
  1: 'ui:grid-cols-1',
  2: 'ui:grid-cols-2',
  3: 'ui:grid-cols-3',
  4: 'ui:grid-cols-4',
} as const;

/**
 * Stocks as cards: a row that scrolls sideways (snapping to cards, keyboard reachable through the
 * cards themselves), or a grid when the CMS sets columns for this width.
 */
export function StockCards({
  header,
  accessibilityLabel,
  symbols,
  renderItem,
  columns,
  loading,
  loadingLabel,
  error,
  empty,
  testID,
}: StockCardsProps) {
  // With nothing to show, the header goes too: a title over nothing would look broken.
  if (!loading && !error && !symbols.length && !empty) return null;
  const cards = loading
    ? [0, 1, 2].map((index) => <StockCardSkeleton key={index} />)
    : symbols.map((symbol) => <Fragment key={symbol}>{renderItem(symbol)}</Fragment>);
  const showsCards = loading || (!error && symbols.length > 0);
  return (
    <Stack gap={12} testID={testID}>
      {header && <SectionHeader {...header} />}
      {showsCards ? (
        <ul
          // Safari drops the list role of a `list-none` list without it.
          role="list"
          aria-label={loading ? `${accessibilityLabel}, ${loadingLabel}` : accessibilityLabel}
          aria-busy={loading || undefined}
          data-testid={testID && `${testID}-${columns ? 'grid' : 'row'}`}
          className={
            columns
              ? `ui:m-0 ui:grid ui:list-none ui:gap-3 ui:p-0 ${GRID[columns]}`
              : // The padding leaves room for the focus ring, which the scrolling row would cut off;
                // the margin takes it back, so the cards line up with the header.
                'ui:-m-1 ui:flex ui:list-none ui:snap-x ui:snap-mandatory ui:scroll-px-1 ui:gap-3 ui:overflow-x-auto ui:p-1'
          }
        >
          {cards.map((card) => (
            <li
              key={card.key}
              className="ui:shrink-0 ui:snap-start"
              style={columns ? undefined : { width: STOCK_CARD_WIDTH }}
            >
              {card}
            </li>
          ))}
        </ul>
      ) : (
        <SectionMessage error={error} empty={empty} testID={testID} />
      )}
    </Stack>
  );
}
