import { Skeleton } from '../../primitives/Skeleton';
import { Text } from '../../primitives/Text';
import { COLUMN_WIDTH, rangePosition, type KeyStatsProps } from './KeyStats.types';

export function KeyStats({ items, range, loading, columns, testID }: KeyStatsProps) {
  const position = range && `${rangePosition(range) * 100}%`;
  return (
    <div data-testid={testID} className="ui:flex ui:flex-col ui:gap-5">
      <dl
        aria-busy={loading || undefined}
        className="ui:m-0 ui:grid ui:gap-5"
        style={{
          gridTemplateColumns: columns
            ? `repeat(${columns}, minmax(0, 1fr))`
            : `repeat(auto-fill, minmax(${COLUMN_WIDTH}px, 1fr))`,
        }}
      >
        {items.map(({ label, value }) => (
          <div key={label} className="ui:flex ui:flex-col ui:gap-1">
            <dt>
              <Text variant="label" tone="muted">
                {label}
              </Text>
            </dt>
            <dd className="ui:m-0">
              {loading ? <Skeleton width={80} height={24} /> : <Text variant="price">{value}</Text>}
            </dd>
          </div>
        ))}
      </dl>
      {range && !loading && (
        <div
          role="img"
          aria-label={range.accessibilityLabel}
          // From low to high is left to right, like the chart.
          dir="ltr"
          className="ui:relative ui:flex ui:h-3 ui:items-center"
        >
          <span className="ui:h-1 ui:w-full ui:rounded-full ui:bg-border-subtle" />
          <span
            className="ui:absolute ui:h-1 ui:rounded-full ui:bg-chart-line"
            style={{ width: position }}
          />
          <span
            className="ui:absolute ui:size-3 ui:rounded-full ui:bg-chart-line"
            style={{ left: position, transform: `translateX(-${position})` }}
          />
        </div>
      )}
    </div>
  );
}
