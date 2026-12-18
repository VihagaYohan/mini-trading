import { Star } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { useReducedMotion } from '../../internal/useReducedMotion.native';
import { touchTarget } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import { STAR_SIZE, type WatchlistStarProps } from './WatchlistStar.types';

export function WatchlistStar({
  saved,
  onToggle,
  accessibilityLabel,
  disabled = false,
  testID,
}: WatchlistStarProps) {
  const { color } = useTheme().theme;
  const reduced = useReducedMotion();
  return (
    <Pressable
      testID={testID}
      onPress={onToggle}
      disabled={disabled}
      accessibilityRole="togglebutton"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: saved, disabled }}
      style={({ pressed }) => ({
        width: touchTarget,
        height: touchTarget,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.5 : 1,
        transform: [{ scale: pressed && !reduced ? 0.9 : 1 }],
      })}
    >
      <Star
        size={STAR_SIZE}
        color={saved ? color.starActive : color.starInactive}
        fill={saved ? color.starActive : 'none'}
      />
    </Pressable>
  );
}
