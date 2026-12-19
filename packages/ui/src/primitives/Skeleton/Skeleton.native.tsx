import { useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { alpha } from '../../internal/alpha';
import { useReducedMotion } from '../../internal/useReducedMotion.native';
import { useTheme } from '../../theme/ThemeProvider.native';
import { skeletonSize, type SkeletonProps } from './Skeleton.types';

/** Of `brand.onSurface`, for a shape on the brand card. */
const ON_BRAND_OPACITY = 0.2;
const RADIUS = { line: 'sm', circle: 'full', block: 'lg' } as const;

export function Skeleton(props: SkeletonProps) {
  const { theme } = useTheme();
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduced) return;
    const step = (toValue: number) =>
      Animated.timing(opacity, { toValue, duration: 1000, useNativeDriver: true });
    const pulse = Animated.loop(Animated.sequence([step(0.5), step(1)]));
    pulse.start();
    return () => {
      pulse.stop();
      opacity.setValue(1);
    };
  }, [opacity, reduced]);

  return (
    <Animated.View
      testID={props.testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        ...skeletonSize(props),
        maxWidth: '100%',
        borderRadius: theme.radius[RADIUS[props.shape ?? 'line']],
        backgroundColor: props.onBrandSurface
          ? alpha(theme.color.brandOnSurface, ON_BRAND_OPACITY)
          : theme.color.borderSubtle,
        opacity,
      }}
    />
  );
}
