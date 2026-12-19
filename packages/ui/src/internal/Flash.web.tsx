import type { ReactNode } from 'react';
import { cn } from './shadcn';

/** A background that appears at once and fades. */
export const Flash = ({ flash, children }: { flash?: 'up' | 'down'; children: ReactNode }) => (
  <span
    className={cn(
      'ui:inline-block ui:rounded-sm',
      !flash && 'ui:transition-colors ui:duration-slow ui:motion-reduce:transition-none',
      flash === 'up' && 'ui:bg-price-flash-up',
      flash === 'down' && 'ui:bg-price-flash-down',
    )}
  >
    {children}
  </span>
);
