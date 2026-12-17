import type { ReactNode } from 'react';
import type { Space } from '../../theme/layout';

export interface StackProps {
  children?: ReactNode;
  /** Default: `column`. A row follows the direction of the language. */
  direction?: 'row' | 'column';
  gap?: Space;
  padding?: Space;
  /** Across the direction. Default: `stretch`. */
  align?: 'start' | 'center' | 'end' | 'stretch';
  /** Along the direction. Default: `start`. */
  justify?: 'start' | 'center' | 'end' | 'between';
  wrap?: boolean;
  /** Takes the room that is left in the Stack around it. */
  grow?: boolean;
  /**
   * Read aloud when it appears: `alert` at once, `status` when the person is idle. Not on iOS, where
   * `Banner`, `ErrorState` and toasts announce their text themselves.
   */
  role?: 'alert' | 'status';
  testID?: string;
}
