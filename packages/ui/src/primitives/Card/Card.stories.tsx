import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card, Stack, Text } from '../..';

const content = (
  <Stack gap={8}>
    <Text variant="titleMd" heading={2}>
      Market summary · نظرة على السوق
    </Text>
    <Text tone="secondary">Prices are simulated. · الأسعار للمحاكاة فقط.</Text>
  </Stack>
);

const meta = {
  title: 'Primitives/Card',
  component: Card,
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Flat: Story = { render: () => <Card>{content}</Card> };
export const Raised: Story = { render: () => <Card variant="raised">{content}</Card> };
export const Brand: Story = {
  render: () => (
    <Card variant="brand">
      <Stack gap={8}>
        <Text variant="titleMd" tone="onBrandSurface" heading={2}>
          Market overview · نظرة على السوق
        </Text>
        <Text tone="onBrandSurface">Prices are simulated. · الأسعار للمحاكاة فقط.</Text>
      </Stack>
    </Card>
  ),
};
export const Interactive: Story = {
  render: () => (
    <Card onPress={() => {}} accessibilityLabel="Market summary">
      {content}
    </Card>
  ),
};
