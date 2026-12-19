import { cn } from '../../internal/shadcn';
import { Press } from '../../internal/Press';
import { buttonTones } from '../Button/Button.types';
import { buttonVariants } from '../Button/variants';
import { Icon } from '../Icon';
import type { IconButtonProps } from './IconButton.types';

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  href,
  variant = 'ghost',
  pressed,
  disabled,
  testID,
}: IconButtonProps) {
  const shown = pressed ? 'primary' : variant;
  return (
    <Press
      testID={testID}
      onPress={onPress}
      href={href}
      disabled={disabled}
      pressed={pressed}
      label={accessibilityLabel}
      className={cn(buttonVariants({ variant: shown, size: 'sm', disabled }), 'ui:size-11 ui:p-0')}
    >
      <Icon name={icon} tone={disabled ? 'muted' : buttonTones[shown]} />
    </Press>
  );
}
