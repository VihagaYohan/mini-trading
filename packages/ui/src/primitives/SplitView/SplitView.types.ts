import type { ReactNode } from 'react';

/**
 * A list on the start side and the item that is open on the end side, for the `expanded` size
 * class (Markets and Watchlist on a tablet in landscape and on a computer).
 */
export interface SplitViewProps {
  /** The list. It scrolls by itself. */
  list: ReactNode;
  /** The open item. Without it, `empty` is shown in its place. */
  detail?: ReactNode;
  /** Translated texts for the pane without an item: "Select a stock", "Choose a company to view…". */
  empty: { title: string; body?: string };
  /** Translated: "Stocks". Names the list pane for screen readers. */
  listLabel: string;
  /** Translated: "Stock details". Names the detail pane for screen readers. */
  detailLabel: string;
  testID?: string;
}

/** The list pane in the design: `Markets · 1180`. */
export const SPLIT_LIST_WIDTH = 390;
