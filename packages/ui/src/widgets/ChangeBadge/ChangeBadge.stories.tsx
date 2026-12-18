import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChangeBadge, Stack } from '../..';

const meta = {
  title: 'Widgets/ChangeBadge',
  component: ChangeBadge,
  args: { direction: 'up', text: '+1.20%' },
} satisfies Meta<typeof ChangeBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  render: () => (
    <Stack gap={8}>
      <ChangeBadge direction="up" text="+1.20%" />
      <ChangeBadge direction="down" text="−0.84%" />
      <ChangeBadge direction="flat" text="0.00%" />
      <ChangeBadge direction="up" text="+$2.24 (+1.20%)" size="md" />
    </Stack>
  ),
};
export const Pill: Story = {
  render: () => (
    <Stack gap={8}>
      <ChangeBadge variant="pill" direction="up" text="+1.20%" />
      <ChangeBadge variant="pill" direction="down" text="−0.84%" />
      <ChangeBadge variant="pill" direction="flat" text="0.00%" />
    </Stack>
  ),
};
