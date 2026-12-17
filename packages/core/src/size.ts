import { createContext, useContext, useSyncExternalStore } from 'react';

/** Phone, tablet and desktop. The page contract uses the same names. */
export const SIZE_CLASSES = ['compact', 'medium', 'expanded'] as const;
export type SizeClass = (typeof SIZE_CLASSES)[number];

/** For widgets, which follow their container and not the window. In points or CSS pixels. */
export function sizeClassOf(width: number): SizeClass {
  if (width < 600) return 'compact';
  return width <= 1024 ? 'medium' : 'expanded';
}

/** `Dimensions` on native, `window` on web. */
export interface WindowSize {
  width(): number;
  /** Calls `listener` when the width may have changed. Returns how to stop. */
  subscribe(listener: () => void): () => void;
}

export const WindowSizeContext = createContext<WindowSize | null>(null);

/** The size class of the window, for navigation and split view. Renders only when it changes. */
export function useSizeClass(): SizeClass {
  const size = useContext(WindowSizeContext);
  if (!size) throw new Error('useSizeClass needs a WindowSizeContext provider');
  const read = () => sizeClassOf(size.width());
  return useSyncExternalStore(size.subscribe, read, read);
}
