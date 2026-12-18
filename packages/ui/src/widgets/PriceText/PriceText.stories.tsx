import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { PriceText, Stack } from '../..';

const meta = {
  title: 'Widgets/PriceText',
  component: PriceText,
  args: { text: '$189.20', value: 189.2 },
} satisfies Meta<typeof PriceText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sizes: Story = {
  render: () => (
    <Stack gap={12} align="start">
      <PriceText text="$189.20" />
      <PriceText text="$189.20" size="lg" />
      <PriceText text="$189.20" size="display" />
    </Stack>
  ),
};

/** Changes every two seconds. */
export const Ticking: Story = {
  render: function TickingStory(args) {
    const [price, setPrice] = useState(189.2);
    useEffect(() => {
      const timer = setInterval(() => setPrice((last) => last + (Math.random() - 0.5) * 2), 2000);
      return () => clearInterval(timer);
    }, []);
    return (
      <Stack align="start">
        <PriceText {...args} value={price} text={`$${price.toFixed(2)}`} />
      </Stack>
    );
  },
};
export const Stale: Story = { args: { stale: true } };
export const Loading: Story = { args: { loading: true } };
