import { Icon } from '../Icon';
import { Text } from '../Text';
import type { SidebarSelectProps } from './SidebarSelect.types';

/**
 * The browser's own select, made invisible over the row: keyboard, screen readers and phones get
 * the native list, and the row looks like the design.
 */
export function SidebarSelect<Value extends string>({
  icon,
  accessibilityLabel,
  value,
  options,
  onChange,
  testID,
}: SidebarSelectProps<Value>) {
  const current = options.find((option) => option.value === value);
  return (
    <div
      className="ui:relative ui:flex ui:min-h-12 ui:items-center ui:rounded-lg ui:hover:bg-border-subtle ui:focus-within:outline-2 ui:focus-within:outline-border-focus"
      style={{ gap: 'var(--mt-space-12)', paddingInline: 'var(--mt-space-16)' }}
    >
      <Icon name={icon} tone="secondary" />
      <span className="ui:min-w-0 ui:flex-1" lang={current?.lang}>
        <Text variant="label" tone="secondary" lines={1}>
          {current?.label ?? ''}
        </Text>
      </span>
      <Icon name="chevronDown" tone="secondary" size="sm" />
      <select
        aria-label={accessibilityLabel}
        data-testid={testID}
        value={value}
        onChange={(event) => onChange(event.target.value as Value)}
        className="ui:absolute ui:inset-0 ui:cursor-pointer ui:opacity-0"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} lang={option.lang}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
