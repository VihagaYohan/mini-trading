import { StyleSheet, View } from 'react-native';
import { Skeleton } from '../../primitives/Skeleton';
import { Text } from '../../primitives/Text';
import { useTheme } from '../../theme/ThemeProvider.native';
import { COLUMN_WIDTH, rangePosition, type KeyStatsProps } from './KeyStats.types';

export function KeyStats({ items, range, loading, testID }: KeyStatsProps) {
  const { color, radius, space } = useTheme().theme;
  const position = range && (`${rangePosition(range) * 100}%` as const);
  const bar = { height: space[4], borderRadius: radius.full };
  return (
    <View testID={testID} style={{ gap: space[20] }}>
      <View style={[styles.grid, { gap: space[20] }]}>
        {items.map(({ label, value }) => (
          // One stop for screen readers: label and value belong together.
          <View key={label} accessible style={[styles.item, { gap: space[4] }]}>
            <Text variant="label" tone="muted">
              {label}
            </Text>
            {loading ? <Skeleton width={80} height={24} /> : <Text variant="price">{value}</Text>}
          </View>
        ))}
      </View>
      {range && !loading && (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={range.accessibilityLabel}
          style={styles.range}
        >
          <View style={[bar, { backgroundColor: color.borderSubtle }]} />
          <View
            style={[bar, styles.filled, { width: position, backgroundColor: color.chartLine }]}
          />
          <View
            style={[
              styles.marker,
              {
                left: position,
                transform: [{ translateX: `-${position as `${number}%`}` }],
                borderRadius: radius.full,
                backgroundColor: color.chartLine,
              },
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  item: { flexGrow: 1, flexBasis: COLUMN_WIDTH },
  // From low to high is left to right, like the chart.
  range: { direction: 'ltr', height: 12, justifyContent: 'center' },
  filled: { position: 'absolute', left: 0 },
  marker: { position: 'absolute', width: 12, height: 12 },
});
