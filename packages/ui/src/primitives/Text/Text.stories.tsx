import type { Meta, StoryObj } from '@storybook/react-vite';
import { Text } from '.';

// Stories use only the public API, so that the app's native Storybook can show the same ones.
const meta = {
  title: 'Primitives/Text',
  component: Text,
  args: { children: 'Apple Inc. · آبل' },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TypeScale: Story = {
  render: () => (
    <>
      <Text variant="display">$189.20</Text>
      <Text variant="titleLg">Good morning · صباح الخير</Text>
      <Text variant="titleMd">Your watchlist · المفضلة</Text>
      <Text variant="bodyLg">Market summary · نظرة على السوق</Text>
      <Text variant="bodyMd">Apple Inc. · شركة آبل</Text>
      <Text variant="label">Key statistics · الإحصاءات الرئيسية</Text>
      <Text variant="caption">Simulated prices · أسعار تجريبية</Text>
      <Text variant="price">$189.20</Text>
    </>
  ),
};

export const Weights: Story = {
  render: () => (
    <>
      <Text weight="regular">Regular · عادي</Text>
      <Text weight="medium">Medium · متوسط</Text>
      <Text weight="semibold">Semibold · شبه عريض</Text>
      <Text weight="bold">Bold · عريض</Text>
    </>
  ),
};

export const Tones: Story = {
  render: () => (
    <>
      <Text tone="primary">Primary</Text>
      <Text tone="secondary">Secondary</Text>
      <Text tone="muted">Muted</Text>
      <Text tone="brand">Brand</Text>
      <Text tone="up">▲ Up</Text>
      <Text tone="down">▼ Down</Text>
      <Text tone="neutral">Neutral</Text>
      <Text tone="success">Success</Text>
      <Text tone="warning">Warning</Text>
      <Text tone="danger">Danger</Text>
      <Text tone="info">Info</Text>
    </>
  ),
};

export const Alignment: Story = {
  render: () => (
    <>
      <Text align="start">Start</Text>
      <Text align="center">Center</Text>
      <Text align="end">End</Text>
    </>
  ),
};

const LONG =
  'Prices come from a simulator and are not real. الأسعار تأتي من محاكاة وليست حقيقية. '.repeat(6);

export const Truncated: Story = {
  render: () => (
    <>
      <Text lines={1}>{LONG}</Text>
      <Text lines={2} variant="label" tone="muted">
        {LONG}
      </Text>
      <Text lines={1} variant="titleLg">
        {LONG}
      </Text>
    </>
  ),
};

/** Switch to Arabic: the sign stays before the number, and the line starts on the right. */
export const PricesInArabic: Story = {
  render: () => (
    <>
      <Text variant="price">−$2.24 (−1.20%)</Text>
      <Text>
        سهم آبل{' '}
        <Text tone="down" ltr>
          ▼ −1.20%
        </Text>{' '}
        اليوم
      </Text>
    </>
  ),
};

export const Heading: Story = {
  args: { heading: 1, variant: 'titleLg', children: 'Markets · الأسواق' },
};

export const ReadAloud: Story = {
  args: { tone: 'up', ltr: true, accessibilityLabel: 'Up 1.20 percent', children: '▲ +1.20%' },
};
