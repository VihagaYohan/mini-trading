import type { ReactNode } from 'react';
import type { Direction } from '../../theme/direction';
import type { SectionHeaderProps } from '../SectionHeader';
import type { SectionEmpty, SectionError } from '../states';

export interface StockCardItem {
  symbol: string;
  /** Formatted: "$189.20". */
  priceText: string;
  /** For the flash when the price moves. */
  price: number;
  direction: Direction;
  /** Formatted, with its sign: "+1.20%". */
  changeText: string;
  /** One translated sentence: "Apple, 189.20 dollars, up 1.2%". */
  accessibilityLabel: string;
  onPress: () => void;
  /** Web: makes the card a link. */
  href?: string;
  /** While the socket is down: greys the price and hides the change. Say it in the label too. */
  stale?: boolean;
}

export interface StockCardsProps {
  header?: Omit<SectionHeaderProps, 'testID'>;
  /** Translated name of the group for screen readers: "Stocks to explore". */
  accessibilityLabel: string;
  /** In order, and the key of each card. */
  symbols: readonly string[];
  /** Renders one card, usually a `StockCard` that reads the live quote of its own symbol. */
  renderItem: (symbol: string) => ReactNode;
  /** A grid of this many columns (as the CMS sets per size class). A horizontal row when omitted. */
  columns?: 1 | 2 | 3 | 4;
  /** Before the first data: three cards of the same size. */
  loading?: boolean;
  /** Translated "Loading": said once with the list's name while the skeletons show. */
  loadingLabel: string;
  error?: SectionError;
  empty?: SectionEmpty;
  testID?: string;
}

/** The card of `CMS · Investing basics`: 150 wide in the horizontal row. */
export const STOCK_CARD_WIDTH = 150;
