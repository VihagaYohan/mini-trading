import type { Meta, StoryObj } from '@storybook/react-vite';
import { samplePrices } from '../samples';
import { Sparkline, Stack } from '../..';

const meta = {
  title: 'Widgets/Sparkline',
  component: Sparkline,
  args: { prices: samplePrices, direction: 'up' },
} satisfies Meta<typeof Sparkline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Directions: Story = {
  render: () => (
    <Stack direction="row" gap={16}>
      <Sparkline prices={samplePrices} direction="up" />
      <Sparkline prices={[...samplePrices].reverse()} direction="down" />
      <Sparkline prices={[5, 5, 5]} direction="flat" />
    </Stack>
  ),
};
