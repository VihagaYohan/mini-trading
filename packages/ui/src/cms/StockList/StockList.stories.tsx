import type { Meta, StoryObj } from '@storybook/react-vite';
import { StockList } from '../..';
import { rowsOf, sampleError, sampleRows } from '../samples';

const meta = {
  title: 'CMS/StockList',
  component: StockList,
  args: {
    header: { title: 'Your watchlist', action: { label: 'See all', onPress: () => {} } },
    accessibilityLabel: 'Your watchlist',
    loadingLabel: 'Loading',
    ...rowsOf(sampleRows.slice(0, 2)),
    empty: {
      icon: 'star',
      title: 'No stocks yet',
      body: 'Star stocks to build your watchlist.',
      action: { label: 'Browse markets', onPress: () => {} },
    },
  },
} satisfies Meta<typeof StockList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = { args: { loading: true, loadingRows: 2 } };
export const Empty: Story = { args: { ...rowsOf([]) } };
export const Error: Story = { args: { error: sampleError } };
export const Stale: Story = {
  args: { ...rowsOf(sampleRows.map((row) => ({ ...row, stale: true }))) },
};
