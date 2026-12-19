import type { Meta, StoryObj } from '@storybook/react-vite';
import { StockCards } from '../..';
import { cardsOf, sampleCards, sampleError } from '../samples';

const meta = {
  title: 'CMS/StockCards',
  component: StockCards,
  args: {
    header: { title: 'Stocks to explore' },
    accessibilityLabel: 'Stocks to explore',
    loadingLabel: 'Loading',
    ...cardsOf([
      ...sampleCards,
      { ...sampleCards[0]!, symbol: 'TSLA', direction: 'flat', changeText: '0.00%' },
    ]),
  },
} satisfies Meta<typeof StockCards>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Row: Story = {};
export const Grid: Story = { args: { columns: 3 } };
export const Loading: Story = { args: { loading: true } };
export const Error: Story = { args: { error: sampleError } };
export const Empty: Story = {
  args: { ...cardsOf([]), empty: { title: 'No stocks to show', body: 'Check back later.' } },
};
