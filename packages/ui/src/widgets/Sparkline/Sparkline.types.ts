import type { Direction } from '../../theme/direction';

export interface SparklineProps {
  /** Oldest first. With fewer than two, the space stays empty. */
  prices: readonly number[];
  /** Gives the colour. The same as the change next to it. */
  direction: Direction;
  testID?: string;
}

/** Decoration: the change next to it says the same in words. */
export const SPARKLINE = { width: 64, height: 32, stroke: 2 } as const;
