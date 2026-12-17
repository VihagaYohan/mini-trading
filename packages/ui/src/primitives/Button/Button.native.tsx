import { Pressable, StyleSheet, View } from 'react-native';
import { Spinner } from '../../internal/Spinner';
import { controlHeight, touchTarget } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { buttonTones, type ButtonProps } from './Button.types';
import { variantStyle } from './variants';

const PADDING = { sm: 12, md: 20, lg: 24 } as const;

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  id,
  testID,
}: ButtonProps) {
  const { theme } = useTheme();
  const tone = disabled ? 'muted' : buttonTones[variant];
  return (
    <Pressable
      id={id}
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      hitSlop={Math.max(0, (touchTarget - controlHeight[size]) / 2)}
      style={({ pressed }) => [
        styles.frame,
        {
          minHeight: controlHeight[size],
          paddingHorizontal: theme.space[PADDING[size]],
          paddingVertical: theme.space[4],
        },
        variantStyle(theme, variant, { pressed, disabled }),
      ]}
    >
      <View style={[styles.content, { gap: theme.space[8] }, loading && styles.hidden]}>
        {icon && <Icon name={icon} tone={tone} />}
        <Text
          variant={size === 'lg' ? 'bodyMd' : 'label'}
          weight="semibold"
          tone={tone}
          align="center"
        >
          {label}
        </Text>
      </View>
      {loading && (
        <View style={[StyleSheet.absoluteFill, styles.frame]}>
          <Spinner tone={tone} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  hidden: { opacity: 0 },
});
