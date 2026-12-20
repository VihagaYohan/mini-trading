export interface KeyStatsProps {
  /** Translated labels and formatted values, in the order to show. */
  items: readonly { label: string; value: string }[];
  /** Where the price is between the lowest and highest of the day. */
  range?: {
    low: number;
    high: number;
    current: number;
    /** Translated: "Day range: $186.52 to $189.74, now $189.20". */
    accessibilityLabel: string;
  };
  /** Keeps the labels and their places. */
  loading?: boolean;
  /** Web: a fixed number of columns, such as 2 in a narrow card. Default: as many as fit. */
  columns?: number;
  testID?: string;
}

/** Two columns on a phone, more where there is room. */
export const COLUMN_WIDTH = 140;

/** 0 to 1. A live price can pass the high for a moment. */
export function rangePosition({ low, high, current }: NonNullable<KeyStatsProps['range']>) {
  if (high <= low) return 0.5;
  return Math.max(0, Math.min(1, (current - low) / (high - low)));
}
