import type { ReactNode } from 'react';
import type { IconName } from '../Icon';

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastOptions {
  /** Translated. */
  message: string;
  /** Default: `success`. */
  tone?: ToastTone;
  action?: { label: string; onPress: () => void };
}

export interface ToastProviderProps {
  children?: ReactNode;
  /** Translated name of the close button. */
  closeLabel: string;
  /** Room to leave at the bottom, such as the height of the tab bar. */
  bottomOffset?: number;
}

export interface ToastHostProps extends Omit<ToastProviderProps, 'children'> {
  toast: ToastOptions | null;
  onClose: () => void;
}

export const toastIcons: Record<ToastTone, IconName> = {
  success: 'success',
  info: 'info',
  error: 'error',
};
