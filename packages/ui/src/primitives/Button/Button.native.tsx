import { Pressable, StyleSheet, View } from 'react-native';
import { Spinner } from '../../internal/Spinner';
import { lightTheme } from '@sarwa/tokens';
import { controlHeight, touchTarget } from '../../theme/layout';
import { textStyles } from '../../theme/typography';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { buttonTones, type ButtonProps } from './Button.types';
import { variantStyle } from './variants';

const PADDING = { sm: 12, md: 20, lg: 24 } as const;
// Sizes are the same in both themes.
const textHeight = Math.round(
  lightTheme.fontSize[textStyles.label.size] * textStyles.label.lineHeight,
);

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
  const link = variant === 'link';
  // A link is as high as its text; the hit area makes up the rest of the touch target.
  const height = link ? textHeight : controlHeight[size];
  return (
    <Pressable
      id={id}
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      hitSlop={Math.max(0, (touchTarget - height) / 2)}
      style={({ pressed }) => [
        styles.frame,
        {
          minHeight: height,
          paddingHorizontal: link ? 0 : theme.space[PADDING[size]],
          paddingVertical: link ? 0 : theme.space[4],
        },
        variantStyle(theme, variant, { pressed, disabled }),
        link && styles.link,
      ]}
    >
      <View style={[styles.content, { gap: theme.space[8] }, loading && styles.hidden]}>
        {icon && <Icon name={icon} tone={tone} />}
        <Text
          variant={size === 'lg' && !link ? 'bodyMd' : 'label'}
          weight={link ? 'bold' : 'semibold'}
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
  link: { borderWidth: 0 },
});
