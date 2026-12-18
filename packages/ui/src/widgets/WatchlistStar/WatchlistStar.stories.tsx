import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { WatchlistStar } from '../..';

const meta = {
  title: 'Widgets/WatchlistStar',
  component: WatchlistStar,
  args: { saved: false, onToggle: () => {}, accessibilityLabel: 'AAPL in watchlist' },
} satisfies Meta<typeof WatchlistStar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Toggle: Story = {
  render: function ToggleStory(args) {
    const [saved, setSaved] = useState(args.saved);
    return <WatchlistStar {...args} saved={saved} onToggle={() => setSaved(!saved)} />;
  },
};
export const Saved: Story = { args: { saved: true } };
export const Disabled: Story = { args: { saved: true, disabled: true } };
