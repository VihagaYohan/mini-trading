import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon, iconNames, Stack, Text } from '../..';

const meta = {
  title: 'Primitives/Icon',
  component: Icon,
  args: { name: 'search' },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const All: Story = {
  render: () => (
    <Stack direction="row" gap={24} wrap>
      {iconNames.map((name) => (
        <Stack key={name} gap={8} align="center">
          <Icon name={name} />
          <Text variant="caption">{name}</Text>
        </Stack>
      ))}
    </Stack>
  ),
};

export const SizesAndTones: Story = {
  render: () => (
    <Stack direction="row" gap={16} align="center">
      <Icon name="info" size="sm" tone="info" />
      <Icon name="success" size="md" tone="success" />
      <Icon name="warning" size="lg" tone="warning" accessibilityLabel="Warning" />
    </Stack>
  ),
};
