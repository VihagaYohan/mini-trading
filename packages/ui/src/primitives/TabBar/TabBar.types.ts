import type { IconName } from '../Icon/Icon.types';

/** One place of the app: Home, Markets, Watchlist, Settings. */
export interface NavItem<Key extends string = string> {
  key: Key;
  /** Translated and short: "Markets". */
  label: string;
  icon: IconName;
  /** Web: makes it a link, so it opens in a new tab too. */
  href?: string;
}

export interface NavProps<Key extends string = string> {
  /** Translated: "Main". Names the navigation for screen readers. */
  accessibilityLabel: string;
  items: readonly NavItem<Key>[];
  /** The place that is open. `null` when none of them is, such as on a page of the CMS. */
  selected: Key | null;
  onSelect: (key: Key) => void;
  testID?: string;
}

/** The bar at the bottom of a phone (the `compact` size class). Two to five places. */
export type TabBarProps<Key extends string = string> = NavProps<Key>;
