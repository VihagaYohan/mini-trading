import { Pressable, StyleSheet } from 'react-native';
import { touchTarget } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import { buttonTones } from '../Button/Button.types';
import { variantStyle } from '../Button/variants';
import { Icon } from '../Icon';
import type { IconButtonProps } from './IconButton.types';

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'ghost',
  pressed: on,
  disabled = false,
  testID,
}: IconButtonProps) {
  const { theme } = useTheme();
  const shown = on ? 'primary' : variant;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={on === undefined ? 'button' : 'togglebutton'}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, checked: on }}
      style={({ pressed }) => [styles.frame, variantStyle(theme, shown, { pressed, disabled })]}
    >
      <Icon name={icon} tone={disabled ? 'muted' : buttonTones[shown]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: touchTarget,
    height: touchTarget,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
