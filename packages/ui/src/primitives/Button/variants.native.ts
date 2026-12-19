import type { Theme } from '@sarwa/tokens';
import type { ViewStyle } from 'react-native';
import type { ButtonVariant } from './Button.types';

/** Shared with IconButton. */
export function variantStyle(
  { color, radius }: Theme,
  variant: ButtonVariant,
  { pressed = false, disabled = false },
): ViewStyle {
  const background = {
    primary: pressed ? color.brandPrimaryPressed : color.brandPrimary,
    secondary: pressed ? color.borderSubtle : color.bgSurface,
    ghost: pressed ? color.borderSubtle : 'transparent',
    destructive: color.statusDanger,
    accent: color.navSelected,
    link: 'transparent',
  };
  return {
    borderWidth: 1,
    borderRadius: radius.md,
    borderColor: variant === 'secondary' && !disabled ? color.borderStrong : 'transparent',
    backgroundColor: disabled && variant !== 'link' ? color.borderSubtle : background[variant],
    opacity: variant === 'destructive' && pressed ? 0.9 : 1,
  };
}
