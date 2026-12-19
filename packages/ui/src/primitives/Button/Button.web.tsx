import { cn } from '../../internal/shadcn';
import { Press } from '../../internal/Press';
import { Spinner } from '../../internal/Spinner';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { buttonTones, type ButtonProps } from './Button.types';
import { buttonVariants } from './variants';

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
      className={cn(
        buttonVariants({ variant, size: variant === 'link' ? null : size, disabled }),
        variant === 'link' && disabled && 'ui:bg-transparent',
      )}
    >
      <span
        className={cn(
          'ui:inline-flex ui:min-w-0 ui:items-center ui:justify-center ui:gap-2',
          loading && 'ui:opacity-0',
        )}
      >
        {icon && <Icon name={icon} tone={tone} />}
        <Text
          variant={size === 'lg' && variant !== 'link' ? 'bodyMd' : 'label'}
          weight={variant === 'link' ? 'bold' : 'semibold'}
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
