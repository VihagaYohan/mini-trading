import type { ReactNode } from 'react';

interface StatusRegionProps {
  /** Without it, the region is empty and has no height. */
  children?: ReactNode;
  /** Read aloud, not shown. */
  label?: string;
  height: number;
  testID?: string;
}

/**
 * Messages in place of content with a known height. It stays on the page while there are none,
 * because screen readers only notice changes in what is there.
 */
export const StatusRegion = ({ children, label, height, testID }: StatusRegionProps) => (
  <div
    role="status"
    data-testid={testID}
    // A button that goes away when pressed, like "Retry", leaves its focus here.
    tabIndex={-1}
    onClick={(event) => event.currentTarget.focus()}
    className="ui:relative ui:flex ui:flex-col ui:items-center ui:justify-center ui:outline-none"
    style={{ minHeight: children ? height : 0 }}
  >
    {children}
    {label && <span className="ui:sr-only">{label}</span>}
  </div>
);
