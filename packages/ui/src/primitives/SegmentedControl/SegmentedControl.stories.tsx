import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { SegmentedControl } from '../..';

const periods = [
  { value: '1d', label: '1D · يوم', accessibilityLabel: '1 day' },
  { value: '1w', label: '1W · أسبوع', accessibilityLabel: '1 week' },
  { value: '1m', label: '1M · شهر', accessibilityLabel: '1 month' },
  { value: '1y', label: '1Y · سنة', accessibilityLabel: '1 year' },
  { value: '5y', label: '5Y · ٥ سنوات', accessibilityLabel: '5 years' },
];

const meta = {
  title: 'Primitives/SegmentedControl',
  component: SegmentedControl,
  args: { accessibilityLabel: 'Period', options: periods, value: '1d', onChange: () => {} },
  render: function Controlled(args) {
    const [value, setValue] = useState(args.value);
    return <SegmentedControl {...args} value={value} onChange={setValue} />;
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Scrolls on a phone. */
export const Periods: Story = {};
export const TwoOptions: Story = {
  args: {
    accessibilityLabel: 'Language',
    value: 'en',
    options: [
      { value: 'en', label: 'English' },
      { value: 'ar', label: 'العربية' },
    ],
  },
};
export const Disabled: Story = { args: { disabled: true } };

/** Words with no box, as "Gainers / Losers" on Home. */
export const Tabs: Story = {
  args: {
    accessibilityLabel: 'Top movers',
    value: 'gainers',
    variant: 'tabs',
    options: [
      { value: 'gainers', label: 'Gainers · الرابحون' },
      { value: 'losers', label: 'Losers · الخاسرون' },
    ],
  },
};
