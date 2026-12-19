import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { linePath, plot } from '../../internal/plot';
import { useTheme } from '../../theme/ThemeProvider.native';
import { directionTones } from '../../theme/direction';
import { toneColors } from '../../theme/tones';
import { SPARKLINE_SIZES, type SparklineProps } from './Sparkline.types';

export function Sparkline({
  prices,
  direction,
  size = 'sm',
  onBrandSurface,
  testID,
}: SparklineProps) {
  const { theme } = useTheme();
  const { width, height, stroke } = SPARKLINE_SIZES[size];
  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height, flexShrink: 0 }}
    >
      {prices.length > 1 && (
        <Svg width={width} height={height}>
          <Path
            d={linePath(plot(prices), width, height)}
            fill="none"
            stroke={
              theme.color[toneColors[onBrandSurface ? 'onBrandSurface' : directionTones[direction]]]
            }
            strokeWidth={stroke}
            strokeLinejoin="round"
          />
        </Svg>
      )}
    </View>
  );
}
