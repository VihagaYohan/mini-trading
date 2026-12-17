import type { ReactNode } from 'react';

interface CardBase {
  children?: ReactNode;
  /** Default: `flat`, with a border. `raised` has a shadow. */
  variant?: 'flat' | 'raised';
  /** Default: 20. */
  padding?: 0 | 12 | 16 | 20 | 24;
  testID?: string;
}

interface StaticCard extends CardBase {
  onPress?: never;
  href?: never;
  accessibilityLabel?: never;
}

/** The whole card is one button or link, so put no other control in it. */
interface PressableCard extends CardBase {
  onPress: () => void;
  /** Web: makes it a link. */
  href?: string;
  accessibilityLabel: string;
}

export type CardProps = StaticCard | PressableCard;
