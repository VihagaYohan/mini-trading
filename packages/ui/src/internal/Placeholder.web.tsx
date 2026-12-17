import type { ReactNode } from 'react';

interface PlaceholderProps {
  /** Read aloud, not shown. */
  label?: string;
  height: number;
  testID?: string;
  children: ReactNode;
}

/** Stands in for content of a known height that is not there. */
export const Placeholder = ({ label, height, testID, children }: PlaceholderProps) => (
  <div
    role="status"
    data-testid={testID}
    className="ui:relative ui:flex ui:flex-col ui:items-center ui:justify-center"
    style={{ minHeight: height }}
  >
    {children}
    {label && <span className="ui:sr-only">{label}</span>}
  </div>
);
