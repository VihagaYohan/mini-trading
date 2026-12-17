import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge, Stack } from '../..';

const meta = {
  title: 'Primitives/Stack',
  component: Stack,
  args: {
    gap: 12,
    children: ['One · ١', 'Two · ٢', 'Three · ٣'].map((label) => (
      <Badge key={label} label={label} />
    )),
  },
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Column: Story = {};
export const Row: Story = { args: { direction: 'row' } };
export const SpaceBetween: Story = { args: { direction: 'row', justify: 'between' } };
