import type { ReactNode } from 'react';
import type { NavProps } from '../TabBar/TabBar.types';

/**
 * The navigation on the start edge of a tablet or a computer. `full` (the `expanded` size class)
 * has the name of the app and labels next to the icons; `rail` (`medium`, T2) is narrow, with labels
 * under them.
 */
export interface SidebarProps<Key extends string = string> extends NavProps<Key> {
  /**
   * Default: `full`. `web` is the trading website's (`Web · Markets · 1440`): wider, the leaf and the
   * name in one row, the open page filled with the brand colour, and `footer` at the bottom. Native
   * draws `web` as `full`.
   */
  variant?: 'full' | 'rail' | 'web';
  /** "Mini Trade", below the mark at the top. Shown in `full` and `web`. Never translated. */
  appName: string;
  /** `web` only: controls pinned to the bottom, such as `SidebarSelect`s. */
  footer?: ReactNode;
}

/** Widths from the design: `Markets · 1180` and `Markets · 820`. */
export const sidebarWidth = { full: 190, rail: 104, web: 220 } as const;
/** The mark at the top: a leaf on the brand colour. */
export const MARK = 52;
