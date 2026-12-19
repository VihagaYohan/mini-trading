import { cn } from './shadcn';
import type { TintedProps } from './Tinted.types';

const BACKGROUND: Record<TintedProps['tone'], string> = {
  neutral: 'ui:bg-border-subtle',
  info: 'ui:bg-status-info/10',
  success: 'ui:bg-status-success/10',
  warning: 'ui:bg-status-warning/10',
  danger: 'ui:bg-status-danger/10',
};

/** A soft background in the colour of a status. */
export const Tinted = ({ tone, children, testID }: TintedProps) => (
  <div data-testid={testID} className={cn('ui:rounded-md', BACKGROUND[tone])}>
    {children}
  </div>
);
