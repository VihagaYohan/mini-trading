import type { Meta, StoryObj } from '@storybook/react-vite';
import { samplePrices } from '../samples';
import { List, StockRow, StockRowSkeleton, StockTableHeader } from '../..';

const meta = {
  title: 'Widgets/StockRow',
  component: StockRow,
  args: {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 189.2,
    priceText: '$189.20',
    direction: 'up',
    changeText: '+1.20%',
    sparkline: samplePrices,
    star: { saved: true, onToggle: () => {}, accessibilityLabel: 'AAPL in watchlist' },
    accessibilityLabel: 'AAPL, Apple Inc., $189.20, up 1.20%',
    onPress: () => {},
  },
} satisfies Meta<typeof StockRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InAList: Story = {
  render: (args) => (
    <List accessibilityLabel="Stocks">
      <StockRow {...args} />
      <StockRow
        {...args}
        symbol="MSFT"
        name="مايكروسوفت"
        direction="down"
        changeText="−0.84%"
        sparkline={[...samplePrices].reverse()}
        star={{ ...args.star!, saved: false }}
        accessibilityLabel="MSFT, مايكروسوفت, $189.20, down 0.84%"
        selected
      />
      <StockRow
        {...args}
        symbol="TSLA"
        name="Tesla Inc. Common Stock Class A"
        accessibilityLabel="TSLA, Tesla Inc. Common Stock Class A, $189.20, up 1.20%"
        stale
      />
    </List>
  ),
};

export const Loading: Story = {
  render: () => (
    <List accessibilityLabel="Stocks">
      <StockRowSkeleton />
      <StockRowSkeleton />
      <StockRowSkeleton />
    </List>
  ),
};

/** `Web · Markets · 1440`: columns under a header. */
export const Table: Story = {
  render: (args) => (
    <List accessibilityLabel="Stocks">
      <StockTableHeader
        labels={{
          symbol: 'Symbol',
          sparkline: '1D',
          price: 'Price',
          change: 'Change',
          percent: '% Change',
        }}
      />
      <StockRow {...args} layout="table" changeAbsText="+2.24" />
      <StockRow
        {...args}
        symbol="MSFT"
        name="Microsoft"
        direction="down"
        changeText="−0.84%"
        changeAbsText="−3.52"
        layout="table"
        accessibilityLabel="MSFT, Microsoft, $189.20, down 0.84%"
      />
    </List>
  ),
};
