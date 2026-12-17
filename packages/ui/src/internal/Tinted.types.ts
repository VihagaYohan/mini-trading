import type { ReactNode } from 'react';

export type StatusTone = 'info' | 'success' | 'warning' | 'danger';

export interface TintedProps {
  tone: StatusTone | 'neutral';
  children: ReactNode;
  testID?: string;
}
