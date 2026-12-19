import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MarketMovers, type MarketMoversProps, type MoversDirection } from '../..';
import { rowsOf, sampleError, sampleRows } from '../samples';

const meta = {
  title: 'CMS/MarketMovers',
  component: MarketMovers,
  args: {
    header: { title: 'Top movers' },
    tabs: [
      { value: 'gainers', label: 'Gainers' },
      { value: 'losers', label: 'Losers' },
    ],
    tabsLabel: 'Top movers',
    direction: 'gainers',
    onDirectionChange: () => {},
    list: {
      accessibilityLabel: 'Gainers',
      loadingLabel: 'Loading',
      ...rowsOf(sampleRows.filter((row) => row.direction === 'up')),
    },
  },
} satisfies Meta<typeof MarketMovers>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Switches between the two lists, as on Home. */
function Switching(args: MarketMoversProps) {
  const [direction, setDirection] = useState<MoversDirection>('gainers');
  const rows = sampleRows.filter(
    (row) => row.direction === (direction === 'gainers' ? 'up' : 'down'),
  );
  return (
    <MarketMovers
      {...args}
      direction={direction}
      onDirectionChange={setDirection}
      list={{
        ...args.list,
        accessibilityLabel: direction,
        loadingLabel: 'Loading',
        ...rowsOf(rows),
      }}
    />
  );
}

export const Default: Story = { render: (args) => <Switching {...args} /> };
export const Loading: Story = {
  args: {
    list: { accessibilityLabel: 'Gainers', loadingLabel: 'Loading', ...rowsOf([]), loading: true },
  },
};
export const Error: Story = {
  args: {
    list: {
      accessibilityLabel: 'Gainers',
      loadingLabel: 'Loading',
      ...rowsOf([]),
      error: sampleError,
    },
  },
};
