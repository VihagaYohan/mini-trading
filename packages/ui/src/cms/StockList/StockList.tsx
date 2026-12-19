import { List } from '../../primitives/List';
import { Stack } from '../../primitives/Stack';
import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { StockRowSkeleton } from '../../widgets/StockRow';
import { SectionHeader, type SectionHeaderProps } from '../SectionHeader';
import { SectionMessage, type SectionEmpty, type SectionError } from '../states';

export interface StockListProps {
  /** A heading above the list, with an optional "See all". */
  header?: Omit<SectionHeaderProps, 'testID'>;
  /** Translated name of the list for screen readers: "Your watchlist". */
  accessibilityLabel: string;
  /** In order, and the key of each row. */
  symbols: readonly string[];
  /**
   * Renders one row, usually a `StockRow`. The app renders it from a component that reads the live
   * quote of its own symbol, so a tick re-renders that row and not the list.
   */
  renderItem: (symbol: string) => ReactNode;
  /** Before the first data: rows of the same height, so the page does not jump. */
  loading?: boolean;
  /** Translated "Loading": said once with the list's name while the skeletons show. */
  loadingLabel: string;
  /** Default: 3. */
  loadingRows?: 1 | 2 | 3 | 4 | 5;
  /** Wins over `symbols`: shown when the data could not be loaded. */
  error?: SectionError;
  /** Shown when `symbols` is empty. Without it, an empty list takes no room. */
  empty?: SectionEmpty;
  testID?: string;
}

/** A titled list of stocks, as in `Home · 390`: "Your watchlist", the movers of the day. */
export function StockList({
  header,
  accessibilityLabel,
  symbols,
  renderItem,
  loading,
  loadingLabel,
  loadingRows = 3,
  error,
  empty,
  testID,
}: StockListProps) {
  // With nothing to show, the header goes too: a title over nothing would look broken.
  if (!loading && !error && !symbols.length && !empty) return null;
  const body = loading ? (
    <List
      accessibilityLabel={`${accessibilityLabel}, ${loadingLabel}`}
      testID={testID && `${testID}-loading`}
    >
      {Array.from({ length: loadingRows }, (_, index) => (
        <StockRowSkeleton key={index} />
      ))}
    </List>
  ) : error || !symbols.length ? (
    <SectionMessage error={error} empty={empty} testID={testID} />
  ) : (
    <List accessibilityLabel={accessibilityLabel} testID={testID && `${testID}-list`}>
      {symbols.map((symbol) => (
        <Fragment key={symbol}>{renderItem(symbol)}</Fragment>
      ))}
    </List>
  );
  return (
    <Stack gap={12} testID={testID}>
      {header && <SectionHeader {...header} />}
      {body}
    </Stack>
  );
}
