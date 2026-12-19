import { EmptyState, ErrorState } from '../primitives/EmptyState';
import type { IconName } from '../primitives/Icon';

/** Translated texts for a section whose data could not be loaded. Retry fetches it again. */
export interface SectionError {
  title: string;
  body?: string;
  retryLabel: string;
  onRetry: () => void;
  /** While the retry runs: the button shows a spinner and keeps the focus. */
  retrying?: boolean;
  /** Default: true. False when the page already says it, as the offline banner does. */
  announce?: boolean;
}

/** Translated texts for a section with nothing to show, and an optional way forward. */
export interface SectionEmpty {
  title: string;
  body?: string;
  icon?: IconName;
  action?: { label: string; onPress: () => void };
}

/** The error or empty card of one section, in its place: the rest of the page stays usable. */
export function SectionMessage({
  error,
  empty,
  testID,
}: {
  error?: SectionError;
  empty?: SectionEmpty;
  testID?: string;
}) {
  if (error) {
    return (
      <ErrorState
        title={error.title}
        body={error.body}
        action={{ label: error.retryLabel, onPress: error.onRetry, loading: error.retrying }}
        announce={error.announce}
        heading={3}
        testID={testID && `${testID}-error`}
      />
    );
  }
  if (!empty) return null;
  return (
    <EmptyState
      icon={empty.icon ?? 'info'}
      title={empty.title}
      body={empty.body}
      action={empty.action}
      heading={3}
      testID={testID && `${testID}-empty`}
    />
  );
}
