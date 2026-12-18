import { cx } from '../../internal/cx';
import { Press } from '../../internal/Press';
import type { SwitchProps } from './Switch.types';

export function Switch({ value, onChange, accessibilityLabel, disabled, testID }: SwitchProps) {
  return (
    <Press
      testID={testID}
      label={accessibilityLabel}
      checked={value}
      disabled={disabled}
      onPress={() => onChange(!value)}
      className="ui:flex ui:h-11 ui:w-[52px] ui:shrink-0 ui:items-center ui:rounded-md ui:border-0 ui:bg-transparent ui:p-0"
    >
      <span
        className={cx(
          'ui:box-border ui:flex ui:h-7 ui:w-full ui:items-center ui:rounded-full ui:p-[3px]', // ui-rules-ignore-line: thumb 22 in a track of 28, as in the design
          value ? 'ui:justify-end ui:bg-brand-primary' : 'ui:justify-start ui:bg-border-strong',
          disabled && 'ui:opacity-50',
        )}
      >
        <span
          className={cx(
            'ui:size-[22px] ui:rounded-full',
            value ? 'ui:bg-brand-on-primary' : 'ui:bg-bg-surface',
          )}
        />
      </span>
    </Press>
  );
}
