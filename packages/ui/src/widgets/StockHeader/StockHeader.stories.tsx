import type { Meta, StoryObj } from '@storybook/react-vite';
import { StockHeader } from '../..';

const meta = {
  title: 'Widgets/StockHeader',
  component: StockHeader,
  args: {
    symbol: 'AAPL',
    name: 'Apple Inc. · آبل',
    exchange: 'NASDAQ',
    price: 189.2,
    priceText: '$189.20',
    direction: 'up',
    changeText: '+$2.24 (+1.20%)',
    periodLabel: 'Today · اليوم',
    star: { saved: true, onToggle: () => {}, accessibilityLabel: 'AAPL in watchlist' },
  },
} satisfies Meta<typeof StockHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stale: Story = { args: { staleLabel: 'Updated 14:32 · حُدّث 14:32' } };
export const Loading: Story = { args: { loading: true } };
