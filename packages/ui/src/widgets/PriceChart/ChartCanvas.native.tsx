import { useEffect, useId, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { areaPath, linePath } from '../../internal/plot';
import { Text } from '../../primitives/Text';
import { useTheme } from '../../theme/ThemeProvider.native';
import {
  AXIS_HEIGHT,
  axisTimes,
  GRID_LINES,
  isolate,
  LINE_WIDTH,
  type ChartCanvasProps,
} from './PriceChart.types';
import { useChart } from './useChart';

const STEP_TIMEOUT = 10_000;
const SPOKEN_INTERVAL = 15_000;

/** react-native-svg ignores the opacity inside of a colour for gradients. */
const stop = (color: string) => ({
  stopColor: color.slice(0, 7),
  stopOpacity: color.length > 7 ? parseInt(color.slice(7), 16) / 255 : 1,
});

export function ChartCanvas({
  points,
  live,
  accessibilityLabel,
  formatPrice,
  formatTime,
  formatAxis,
  height,
  testID,
}: ChartCanvasProps) {
  const { color, radius, space } = useTheme().theme;
  const gradient = useId();
  const [width, setWidth] = useState(0);
  const chart = useChart({ points, formatPrice, formatTime });
  const { drawing, active, last, tooltip, clear } = chart;

  // A screen reader does not say when it leaves the chart, so a point that it chose goes away.
  const [steps, setSteps] = useState(0);
  const latestClear = useRef(clear);
  const chosen = useRef(false);
  useEffect(() => {
    latestClear.current = clear;
    chosen.current = active !== null;
  });
  // Nor when it arrives, so what it reads is renewed now and then.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!chosen.current) latestClear.current();
    }, SPOKEN_INTERVAL);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!steps) return;
    const timer = setTimeout(() => latestClear.current(), STEP_TIMEOUT);
    return () => clearTimeout(timer);
  }, [steps]);

  const plotHeight = height - (formatAxis ? AXIS_HEIGHT : 0);

  const onTouch = ({ nativeEvent }: GestureResponderEvent) => {
    if (width) chart.selectAt(nativeEvent.locationX / width);
  };
  const at = (index: number) => ({
    cx: drawing[index]!.x * width,
    cy: drawing[index]!.y * plotHeight,
  });
  const activeX = active === null ? 0 : drawing[active]!.x;

  return (
    // React Native also swaps `left` and `right` in Arabic, unless the direction is set.
    <View testID={testID} style={styles.ltr}>
      <View
        testID={testID && `${testID}-plot`}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: chart.spoken.text }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          chart.step(nativeEvent.actionName === 'increment' ? 1 : -1);
          setSteps((count) => count + 1);
        }}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={onTouch}
        onResponderMove={onTouch}
        onResponderRelease={chart.clear}
        // The screen may take the touch to scroll.
        onResponderTerminationRequest={() => true}
        onResponderTerminate={chart.clear}
        style={{ height: plotHeight }}
      >
        {/* Touches count from the edge of the chart, not of a part of it. */}
        <View style={[StyleSheet.absoluteFill, styles.untouchable]}>
          {width > 0 && (
            <Svg width={width} height={plotHeight}>
              <Defs>
                <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" {...stop(color.chartAreaTop)} />
                  <Stop offset="1" {...stop(color.chartAreaBottom)} />
                </LinearGradient>
              </Defs>
              {GRID_LINES.map((y) => (
                <Path key={y} d={`M0 ${y * plotHeight}H${width}`} stroke={color.chartGrid} />
              ))}
              <Path d={areaPath(drawing, width, plotHeight)} fill={`url(#${gradient})`} />
              <Path
                d={linePath(drawing, width, plotHeight)}
                fill="none"
                stroke={color.chartLine}
                strokeWidth={LINE_WIDTH}
                strokeLinejoin="round"
              />
              {active === null ? (
                <>
                  {live && <Circle {...at(last)} r={9} fill={color.chartLine} opacity={0.2} />}
                  <Circle {...at(last)} r={4} fill={color.chartLine} />
                </>
              ) : (
                <>
                  <Path d={`M${activeX * width} 0V${plotHeight}`} stroke={color.chartCrosshair} />
                  <Circle
                    {...at(active)}
                    r={5}
                    fill={color.chartLine}
                    stroke={color.bgSurface}
                    strokeWidth={2}
                  />
                </>
              )}
            </Svg>
          )}
          {tooltip && (
            <View
              testID={testID && `${testID}-tooltip`}
              style={[
                styles.tooltip,
                {
                  gap: space[8],
                  paddingHorizontal: space[12],
                  paddingVertical: space[8],
                  borderRadius: radius.md,
                  backgroundColor: color.brandPrimary,
                  left: `${activeX * 100}%`,
                  // Moves back by the same share of its own width, so it never leaves the chart.
                  transform: [{ translateX: `-${activeX * 100}%` }],
                },
              ]}
            >
              <Text variant="label" weight="semibold" tone="onBrand" ltr>
                {tooltip.price}
              </Text>
              <Text variant="label" tone="onBrand">
                {tooltip.time}
              </Text>
            </View>
          )}
        </View>
      </View>
      {formatAxis && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.axis}
        >
          {axisTimes(points).map((time) => (
            <Text key={time} variant="caption" tone="muted">
              {isolate(formatAxis(time))}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ltr: { direction: 'ltr' },
  untouchable: { pointerEvents: 'none' },
  tooltip: { position: 'absolute', top: 0, flexDirection: 'row' },
  axis: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: AXIS_HEIGHT,
  },
});
