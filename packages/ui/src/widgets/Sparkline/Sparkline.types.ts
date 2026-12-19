import type { Direction } from '../../theme/direction';

export interface SparklineProps {
  /** Oldest first. With fewer than two, the space stays empty. */
  prices: readonly number[];
  /** Gives the colour. The same as the change next to it. */
  direction: Direction;
  /** Default: `sm`, 64 by 32, for rows. `lg`, 120 by 56, for summary cards. */
  size?: 'sm' | 'lg';
  /**
   * On a brand surface, such as `MarketSummaryCard`: drawn in the colour of the text there, because
   * the price colours are too faint on it. The change next to it keeps its arrow and sign.
   */
  onBrandSurface?: boolean;
  testID?: string;
}

/** Decoration: the change next to it says the same in words. */
export const SPARKLINE = { width: 64, height: 32, stroke: 2 } as const;
export const SPARKLINE_SIZES = {
  sm: SPARKLINE,
  lg: { width: 120, height: 56, stroke: 2 },
} as const;
