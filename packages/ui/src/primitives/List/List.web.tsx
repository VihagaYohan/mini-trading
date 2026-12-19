import { Children } from 'react';
import { cn } from '../../internal/shadcn';
import { Press } from '../../internal/Press';
import { Text } from '../Text';
import type { ListItemProps, ListProps } from './List.types';

export function List({ children, accessibilityLabel, testID }: ListProps) {
  return (
    // Safari drops the role of a list without bullets, so say it.
    <ul
      role="list"
      aria-label={accessibilityLabel}
      data-testid={testID}
      className="ui:m-0 ui:box-border ui:list-none ui:divide-y ui:divide-border-subtle ui:overflow-hidden ui:rounded-lg ui:border ui:border-border-subtle ui:bg-bg-surface ui:p-0"
    >
      {Children.map(children, (child) => child && <li>{child}</li>)}
    </ul>
  );
}

export function ListItem({
  title,
  subtitle,
  leading,
  meta,
  action,
  onPress,
  href,
  selected,
  size = 'md',
  accessibilityLabel,
  disabled,
  busy,
  testID,
}: ListItemProps) {
  const content = (
    <>
      {leading}
      <span
        className={cn(
          'ui:flex ui:flex-1 ui:flex-col',
          // Room for a symbol, whatever else is in the row.
          size === 'lg' ? 'ui:min-w-16' : 'ui:min-w-0',
        )}
      >
        <Text
          weight={size === 'lg' ? 'bold' : 'semibold'}
          lines={1}
          tone={disabled ? 'muted' : 'primary'}
        >
          {title}
        </Text>
        {subtitle && (
          <Text variant="caption" tone="muted" lines={1}>
            {subtitle}
          </Text>
        )}
      </span>
      {meta}
    </>
  );
  const row = cn(
    size === 'lg' ? 'ui:min-h-20 ui:ps-3' : 'ui:min-h-14 ui:ps-4',
    size === 'md' ? 'ui:pe-4' : action ? 'ui:pe-1' : 'ui:pe-3',
    'ui:box-border ui:flex ui:w-full ui:min-w-0 ui:flex-1 ui:items-center ui:py-2',
    // As in the design: rows of stocks are tighter.
    size === 'lg' ? 'ui:gap-2' : 'ui:gap-3',
  );

  return (
    <div
      data-testid={testID}
      className={cn('ui:flex ui:items-center', selected && 'ui:bg-price-flash-up/50')}
    >
      {onPress || href !== undefined ? (
        <Press
          onPress={onPress}
          href={href}
          disabled={disabled}
          busy={busy}
          current={selected}
          ring="inside"
          label={accessibilityLabel}
          className={cn(
            row,
            'ui:border-0 ui:bg-transparent',
            !disabled &&
              !busy &&
              !selected &&
              'ui:hover:bg-border-subtle ui:active:bg-border-subtle',
          )}
        >
          {content}
        </Press>
      ) : (
        <div className={row}>{content}</div>
      )}
      {action && (
        <span className={cn('ui:flex ui:shrink-0', size === 'lg' ? 'ui:pe-3' : 'ui:pe-2')}>
          {action}
        </span>
      )}
    </div>
  );
}
