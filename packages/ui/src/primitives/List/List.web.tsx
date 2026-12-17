import { Children } from 'react';
import { cx } from '../../internal/cx';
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
  disabled,
  testID,
}: ListItemProps) {
  const content = (
    <>
      {leading}
      <span className="ui:flex ui:min-w-0 ui:flex-1 ui:flex-col">
        <Text weight="semibold" lines={1} tone={disabled ? 'muted' : 'primary'}>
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
  const row =
    'ui:box-border ui:flex ui:min-h-14 ui:w-full ui:min-w-0 ui:flex-1 ui:items-center ui:gap-3 ui:px-4 ui:py-2';

  return (
    <div
      data-testid={testID}
      className={cx('ui:flex ui:items-center', selected && 'ui:bg-price-flash-up')}
    >
      {onPress || href !== undefined ? (
        <Press
          onPress={onPress}
          href={href}
          disabled={disabled}
          current={selected}
          className={cx(
            row,
            // The list cuts off what is outside of it, so the focus ring goes inside.
            'ui:border-0 ui:bg-transparent ui:focus-visible:-outline-offset-2',
            !disabled && !selected && 'ui:hover:bg-border-subtle ui:active:bg-border-subtle',
          )}
        >
          {content}
        </Press>
      ) : (
        <div className={row}>{content}</div>
      )}
      {action && <span className="ui:flex ui:shrink-0 ui:pe-2">{action}</span>}
    </div>
  );
}
