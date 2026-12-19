import type { DividerProps } from './Divider.types';

/** A 1 px line between sections, in the subtle border colour. */
export function Divider({ testID }: DividerProps) {
  // Decoration, as on native: the headings already split the page for screen readers.
  return (
    <hr
      aria-hidden
      data-testid={testID}
      className="ui:m-0 ui:h-px ui:border-0 ui:bg-border-subtle"
    />
  );
}
