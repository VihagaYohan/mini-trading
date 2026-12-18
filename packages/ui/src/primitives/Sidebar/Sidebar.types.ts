import type { NavProps } from '../TabBar/TabBar.types';

/**
 * The navigation on the start edge of a tablet or a computer. `full` (the `expanded` size class)
 * has the name of the app and labels next to the icons; `rail` (`medium`, T2) is narrow, with labels
 * under them.
 */
export interface SidebarProps<Key extends string = string> extends NavProps<Key> {
  /** Default: `full`. */
  variant?: 'full' | 'rail';
  /** "Mini Trade", next to the mark at the top. Shown in `full` only. Never translated. */
  appName: string;
}

/** Widths from the design: `Markets · 1180` and `Markets · 820`. */
export const sidebarWidth = { full: 190, rail: 104 } as const;
/** The mark at the top: a leaf on the brand colour. */
export const MARK = 52;
