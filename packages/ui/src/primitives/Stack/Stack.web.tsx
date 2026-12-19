import { cn } from '../../internal/shadcn';
import type { StackProps } from './Stack.types';

const ALIGN = {
  start: 'ui:items-start',
  center: 'ui:items-center',
  end: 'ui:items-end',
  stretch: 'ui:items-stretch',
};
const JUSTIFY = {
  start: 'ui:justify-start',
  center: 'ui:justify-center',
  end: 'ui:justify-end',
  between: 'ui:justify-between',
};

export function Stack({
  children,
  direction = 'column',
  gap = 0,
  padding = 0,
  align = 'stretch',
  justify = 'start',
  wrap,
  grow,
  role,
  testID,
}: StackProps) {
  return (
    <div
      role={role}
      data-testid={testID}
      className={cn(
        'ui:box-border ui:flex ui:min-w-0',
        direction === 'row' ? 'ui:flex-row' : 'ui:flex-col',
        ALIGN[align],
        JUSTIFY[justify],
        wrap && 'ui:flex-wrap',
        grow && 'ui:flex-1',
      )}
      style={{ gap: `var(--mt-space-${gap})`, padding: `var(--mt-space-${padding})` }}
    >
      {children}
    </div>
  );
}
