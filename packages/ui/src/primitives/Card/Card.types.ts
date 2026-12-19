import type { ReactNode } from 'react';

interface CardBase {
  children?: ReactNode;
  /**
   * Default: `flat`, with a border. `raised` has a shadow. `brand` is filled with the dark brand green
   * in both themes, for one highlight per screen: its texts and icons use the tone `onBrandSurface`.
   */
  variant?: 'flat' | 'raised' | 'brand';
  /** Default: 20. */
  padding?: 0 | 12 | 16 | 20 | 24;
  testID?: string;
}

interface StaticCard extends CardBase {
  onPress?: never;
  href?: never;
  accessibilityLabel?: never;
  labelCoversContent?: never;
}

/** The whole card is one button or link, so put no other control in it. */
interface PressableCard extends CardBase {
  onPress: () => void;
  /** Web: makes it a link. */
  href?: string;
  accessibilityLabel: string;
  /**
   * The label already says everything the card shows (a stock card: symbol, price, change), so
   * screen readers on the web skip the content and read the card once. Native always reads the label.
   */
  labelCoversContent?: boolean;
}

export type CardProps = StaticCard | PressableCard;
