import type { Meta, StoryObj } from '@storybook/react-vite';
import { List, ListItem, SplitView, Stack, Text } from '../..';

const list = (
  <Stack padding={16}>
    <List accessibilityLabel="Stocks">
      <ListItem title="AAPL" subtitle="Apple Inc." selected onPress={() => {}} />
      <ListItem title="MSFT" subtitle="Microsoft" onPress={() => {}} />
      <ListItem title="NVDA" subtitle="NVIDIA" onPress={() => {}} />
    </List>
  </Stack>
);

const meta = {
  title: 'Primitives/SplitView',
  component: SplitView,
  args: {
    list,
    listLabel: 'Stocks',
    detailLabel: 'Stock details',
    empty: { title: 'Select a stock', body: 'Choose a company to view its price and chart.' },
  },
} satisfies Meta<typeof SplitView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithDetail: Story = {
  args: {
    detail: (
      <Stack padding={24} gap={8}>
        <Text variant="titleMd" heading={1}>
          Apple Inc.
        </Text>
        <Text tone="secondary">The detail pane scrolls by itself.</Text>
      </Stack>
    ),
  },
};
export const Arabic: Story = {
  args: {
    listLabel: 'الأسهم',
    detailLabel: 'تفاصيل السهم',
    empty: { title: 'اختر سهمًا', body: 'اختر شركة لعرض سعرها ورسمها البياني.' },
  },
};
