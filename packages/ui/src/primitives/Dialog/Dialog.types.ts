import type { ReactNode } from 'react';
import type { IconName } from '../Icon';

export interface DialogProps {
  open: boolean;
  /** For the close button, Escape, the back button of Android and a press outside. */
  onClose: () => void;
  /** Translated name of the close button. */
  closeLabel: string;
  title: string;
  icon?: IconName;
  children?: ReactNode;
  /** `Button`s, the main one first. Stacked on a phone, next to each other from 600 px. */
  actions?: ReactNode;
  testID?: string;
}
