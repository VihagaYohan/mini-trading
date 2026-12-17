import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { IconButton, Stack } from '../..';

const meta = {
  title: 'Primitives/IconButton',
  component: IconButton,
  args: { icon: 'search', accessibilityLabel: 'Search' },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack direction="row" gap={12}>
      <IconButton icon="back" accessibilityLabel="Back" />
      <IconButton icon="filter" accessibilityLabel="Filter" variant="secondary" />
      <IconButton icon="plus" accessibilityLabel="Add" variant="primary" />
      <IconButton icon="trash" accessibilityLabel="Delete" variant="destructive" />
    </Stack>
  ),
};

export const Disabled: Story = { args: { disabled: true } };

export const Toggle: Story = {
  render: function ToggleStory() {
    const [on, setOn] = useState(true);
    return (
      <IconButton icon="bell" accessibilityLabel="Alerts" pressed={on} onPress={() => setOn(!on)} />
    );
  },
};
