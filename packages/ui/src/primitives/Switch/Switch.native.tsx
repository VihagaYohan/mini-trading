import { Switch as NativeSwitch } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import type { SwitchProps } from './Switch.types';

/** The switch of the system, in our colours: it has the size and feel that people know. */
export function Switch({
  value,
  onChange,
  accessibilityLabel,
  disabled = false,
  testID,
}: SwitchProps) {
  const { color } = useTheme().theme;
  return (
    <NativeSwitch
      testID={testID}
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      trackColor={{ false: color.borderStrong, true: color.brandPrimary }}
      ios_backgroundColor={color.borderStrong}
      thumbColor={value ? color.brandOnPrimary : color.bgSurface}
    />
  );
}
