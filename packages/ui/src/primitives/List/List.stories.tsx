import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon, IconButton, List, ListItem, Text } from '../..';

const meta = {
  title: 'Primitives/List',
  component: List,
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

const open = () => {};

export const Settings: Story = {
  render: () => (
    <List accessibilityLabel="Settings">
      <ListItem
        leading={<Icon name="language" />}
        title="Language · اللغة"
        subtitle="English · الإنجليزية"
        meta={<Icon name="forward" tone="muted" />}
        onPress={open}
      />
      <ListItem
        leading={<Icon name="bell" />}
        title="Alerts · التنبيهات"
        meta={<Icon name="forward" tone="muted" />}
        onPress={open}
        disabled
      />
      <ListItem title="Version · الإصدار" meta={<Text tone="muted">1.0.0</Text>} />
    </List>
  ),
};

export const Stocks: Story = {
  render: () => (
    <List accessibilityLabel="Stocks">
      {['AAPL', 'MSFT', 'TSLA'].map((symbol, index) => (
        <ListItem
          key={symbol}
          title={symbol}
          subtitle="A long company name that has to be cut off at the end of the line · اسم شركة طويل"
          meta={<Text variant="price">$189.20</Text>}
          action={<IconButton icon="star" accessibilityLabel={`Save ${symbol}`} pressed={false} />}
          onPress={open}
          selected={index === 1}
        />
      ))}
    </List>
  ),
};
