export interface WatchlistStarProps {
  saved: boolean;
  onToggle: () => void;
  /** Translated, with the stock, and the same in both states: "AAPL in watchlist". */
  accessibilityLabel: string;
  disabled?: boolean;
  testID?: string;
}

export const STAR_SIZE = 22;
