import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge, Stack } from '../..';

const meta = {
  title: 'Primitives/Badge',
  component: Badge,
  args: { label: 'Draft · مسودة' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Tones: Story = {
  render: () => (
    <Stack direction="row" gap={8} wrap>
      <Badge label="Draft · مسودة" />
      <Badge tone="success" icon="success" label="Published · منشور" />
      <Badge tone="warning" icon="warning" label="Missing Arabic · العربية ناقصة" />
      <Badge tone="danger" icon="error" label="Failed · فشل" />
      <Badge tone="info" icon="clock" label="Scheduled · مجدول" />
      <Badge tone="outline" label="v4" />
    </Stack>
  ),
};
