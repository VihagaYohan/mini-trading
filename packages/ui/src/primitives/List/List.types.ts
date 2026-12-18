import type { ReactNode } from 'react';

export interface ListProps {
  /** `ListItem`s. The lines between them are drawn here. */
  children?: ReactNode;
  accessibilityLabel?: string;
  testID?: string;
}

export interface ListItemProps {
  title: string;
  subtitle?: string;
  /** An icon, logo or avatar. */
  leading?: ReactNode;
  /** At the end and part of the press, such as a price. Not for controls. */
  meta?: ReactNode;
  /** At the end and next to the press, such as a star button. */
  action?: ReactNode;
  onPress?: () => void;
  /** Web: makes it a link. Native needs `onPress` too. */
  href?: string;
  /** The item that is open in the pane next to the list. */
  selected?: boolean;
  /** Default: `md`, 56 high. `lg` is 80, for rows with two lines at the end. */
  size?: 'md' | 'lg';
  /** One sentence in place of the texts, for rows full of numbers. Needs `onPress` or `href`. */
  accessibilityLabel?: string;
  disabled?: boolean;
  /**
   * While the press is being handled: cannot be pressed again, but keeps the focus and says that it
   * works, unlike `disabled`.
   */
  busy?: boolean;
  testID?: string;
}
