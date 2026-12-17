import { cx } from '../../internal/cx';
import { Press } from '../../internal/Press';
import { Spinner } from '../../internal/Spinner';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { buttonTones, type ButtonProps } from './Button.types';
import { DISABLED, variantClasses } from './variants';

const SIZE = {
  // The invisible frame makes the touch area at least 44 high.
  sm: 'ui:min-h-9 ui:px-3 ui:py-1 ui:after:absolute ui:after:inset-x-0 ui:after:-inset-y-1.5',
  md: 'ui:min-h-12 ui:px-5 ui:py-2',
  lg: 'ui:min-h-14 ui:px-6 ui:py-3',
};

export function Button({
  label,
  onPress,
  href,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  loading,
  submit,
  id,
  testID,
}: ButtonProps) {
  const tone = disabled ? 'muted' : buttonTones[variant];
  return (
    <Press
      id={id}
      testID={testID}
      onPress={onPress}
      href={href}
      disabled={disabled}
      busy={loading}
      submit={submit}
      className={cx(
        'ui:relative ui:inline-flex ui:items-center ui:justify-center ui:rounded-md ui:border',
        SIZE[size],
        disabled ? DISABLED : variantClasses[variant],
      )}
    >
      <span
        className={cx(
          'ui:inline-flex ui:min-w-0 ui:items-center ui:justify-center ui:gap-2',
          loading && 'ui:opacity-0',
        )}
      >
        {icon && <Icon name={icon} tone={tone} />}
        <Text
          variant={size === 'lg' ? 'bodyMd' : 'label'}
          weight="semibold"
          tone={tone}
          align="center"
        >
          {label}
        </Text>
      </span>
      {loading && (
        <span className="ui:absolute ui:inset-0 ui:flex ui:items-center ui:justify-center">
          <Spinner tone={tone} />
        </span>
      )}
    </Press>
  );
}
