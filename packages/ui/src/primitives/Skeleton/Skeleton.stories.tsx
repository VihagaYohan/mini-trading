import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton, Stack } from '../..';

const meta = {
  title: 'Primitives/Skeleton',
  component: Skeleton,
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = {};
export const Circle: Story = { args: { shape: 'circle' } };
export const Block: Story = { args: { shape: 'block' } };

export const ListRow: Story = {
  render: () => (
    <Stack direction="row" gap={12} align="center">
      <Skeleton shape="circle" />
      <Stack gap={8} grow>
        <Skeleton width="60%" />
        <Skeleton width="40%" height={12} />
      </Stack>
      <Skeleton width={80} />
    </Stack>
  ),
};
