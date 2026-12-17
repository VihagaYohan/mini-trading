import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { RangeSelector, type ChartRange } from '../..';

const meta = {
  title: 'Widgets/RangeSelector',
  component: RangeSelector,
  args: {
    accessibilityLabel: 'Time range',
    names: { '1D': '1 day', '1W': '1 week', '1M': '1 month', '1Y': '1 year', '5Y': '5 years' },
    value: '1D',
    onChange: () => {},
  },
} satisfies Meta<typeof RangeSelector>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function Controlled(args) {
    const [value, setValue] = useState<ChartRange>(args.value);
    return <RangeSelector {...args} value={value} onChange={setValue} />;
  },
};
export const Disabled: Story = { args: { disabled: true } };
