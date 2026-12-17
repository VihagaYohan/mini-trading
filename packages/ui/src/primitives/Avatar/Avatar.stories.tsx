import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, Stack } from '../..';

const IMAGE =
  'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="teal" d="M0 0h8v8H0z"/><circle cx="4" cy="4" r="2" fill="white"/></svg>';

const meta = {
  title: 'Primitives/Avatar',
  component: Avatar,
  args: { name: 'Maya Ali' },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {
  render: () => (
    <Stack direction="row" gap={12} align="center">
      <Avatar name="AAPL" />
      <Avatar name="Maya Ali" size="md" />
      <Avatar name="مايا علي" size="md" />
      <Avatar accessibilityLabel="Guest" />
      <Avatar name="Image" size="md" imageUrl={IMAGE} />
    </Stack>
  ),
};
