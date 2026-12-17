import { SegmentedControl } from '../../primitives/SegmentedControl';

/** In the order of the contracts. The short forms are the same in both languages. */
export const chartRanges = ['1D', '1W', '1M', '1Y', '5Y'] as const;
export type ChartRange = (typeof chartRanges)[number];

export interface RangeSelectorProps {
  /** Translated: "Time range". */
  accessibilityLabel: string;
  /** What screen readers say, translated: "1 day". */
  names: Record<ChartRange, string>;
  value: ChartRange;
  onChange: (range: ChartRange) => void;
  disabled?: boolean;
  testID?: string;
}

export const RangeSelector = ({ names, ...props }: RangeSelectorProps) => (
  <SegmentedControl
    {...props}
    options={chartRanges.map((range) => ({
      value: range,
      label: range,
      accessibilityLabel: names[range],
    }))}
  />
);
