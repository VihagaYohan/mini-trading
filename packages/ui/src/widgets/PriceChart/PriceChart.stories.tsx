import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { formatPrice, formatTime, samplePoints } from '../samples';
import { PriceChart, type PriceChartProps } from '../..';

const meta = {
  title: 'Widgets/PriceChart',
  component: PriceChart,
  args: {
    points: samplePoints,
    accessibilityLabel: '1 day: up 1.20%',
    formatPrice,
    formatTime: (time) => `17 ديسمبر، ${formatTime(time)}`,
    formatAxis: formatTime,
    onRetry: () => {},
    texts: {
      loading: 'Loading 1 day',
      errorTitle: 'Chart unavailable · الرسم البياني غير متاح',
      errorBody: 'Try loading this time range again. · حاول مرة أخرى.',
      retry: 'Retry · أعد المحاولة',
      emptyTitle: 'No data for this range · لا توجد بيانات',
      emptyBody: 'Try a different time range. · جرّب فترة أخرى.',
    },
  },
} satisfies Meta<typeof PriceChart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Move over it, or focus it and press the arrow keys. */
export const Default: Story = {};

/** A new price every second. */
export const Live: Story = {
  args: { live: true },
  render: function LiveStory(args: PriceChartProps) {
    const [points, setPoints] = useState(args.points);
    useEffect(() => {
      const timer = setInterval(
        () =>
          setPoints((all) => {
            const last = all.at(-1)!;
            const price = last.price + (Math.random() - 0.5) / 2;
            return [...all, { time: last.time + 60_000, price }];
          }),
        1000,
      );
      return () => clearInterval(timer);
    }, []);
    return <PriceChart {...args} points={points} />;
  },
};
export const Loading: Story = { args: { state: 'loading' } };
export const Failed: Story = { args: { state: 'error' } };
export const Empty: Story = { args: { points: [] } };
export const OnePoint: Story = { args: { points: samplePoints.slice(0, 1) } };
