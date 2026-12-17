import { cx } from '../../internal/cx';
import { Press } from '../../internal/Press';
import { buttonTones } from '../Button/Button.types';
import { DISABLED, variantClasses } from '../Button/variants';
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
      className={cx(
        'ui:inline-flex ui:size-11 ui:shrink-0 ui:items-center ui:justify-center ui:rounded-md ui:border ui:p-0',
        disabled ? DISABLED : variantClasses[shown],
      )}
    >
      <Icon name={icon} tone={disabled ? 'muted' : buttonTones[shown]} />
    </Press>
  );
}
