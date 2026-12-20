import type { ReactNode } from 'react';

interface HideIfNarrowProps {
  width: number;
  height: number;
  children: ReactNode;
}

/**
 * In a row: gives its room to the others, and shows its content only if all of it fits. The content
 * comes after an empty item, so without room it wraps to a second line, which is cut off.
 */
export const HideIfNarrow = ({ width, height, children }: HideIfNarrowProps) => (
  <span
    className="ui:flex ui:min-w-0 ui:shrink ui:flex-wrap ui:overflow-hidden"
    style={{ width, height }}
  >
    <span style={{ height }} />
    {children}
  </span>
);

/** In a row: does not give room to the others. */
export const KeepWidth = ({ children }: { children: ReactNode }) => (
  <span className="ui:shrink-0">{children}</span>
);

/** A table cell of a fixed width, so a header above lines up. Its content sits at the end. */
export const Column = ({ width, children }: { width: number; children?: ReactNode }) => (
  <span className="ui:flex ui:shrink-0 ui:justify-end" style={{ width }}>
    {children}
  </span>
);
