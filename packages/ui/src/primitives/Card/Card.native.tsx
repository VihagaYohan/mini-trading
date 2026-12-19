import { Pressable, View, type ViewStyle } from 'react-native';
import { alpha } from '../../internal/alpha';

import { InsideRow } from '../../internal/InsideRow';
import { raisedShadow } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import type { CardProps } from './Card.types';

/** A pressed brand card dims, the way the system's filled controls do. */
const PRESSED_OPACITY = 0.85;

/**
 * How a pressed card looks. The green of a brand card stays green in both themes, where a lighter
 * outline would hardly show, so it dims; any other card gets a stronger outline.
 */
export function pressedCardStyle(
  variant: NonNullable<CardProps['variant']>,
  color: { borderStrong: string },
): ViewStyle {
  return variant === 'brand' ? { opacity: PRESSED_OPACITY } : { borderColor: color.borderStrong };
}

export function Card({
  children,
  variant = 'flat',
  padding = 20,
  onPress,
  accessibilityLabel,
  testID,
}: CardProps) {
  const { theme } = useTheme();
  const style: ViewStyle = {
    padding: theme.space[padding],
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: variant === 'flat' ? theme.color.borderSubtle : 'transparent',
    backgroundColor: variant === 'brand' ? theme.color.brandSurface : theme.color.bgSurface,
    ...(variant === 'raised' && { boxShadow: raisedShadow(alpha(theme.color.bgOverlay, 0.07)) }),
  };
  if (!onPress) {
    return (
      <View testID={testID} style={style}>
        <InsideRow value={false}>{children}</InsideRow>
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [style, pressed && pressedCardStyle(variant, theme.color)]}
    >
      <InsideRow value={false}>{children}</InsideRow>
    </Pressable>
  );
}
