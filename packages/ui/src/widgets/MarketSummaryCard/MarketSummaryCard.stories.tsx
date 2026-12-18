import type { Meta, StoryObj } from '@storybook/react-vite';
import { samplePrices } from '../samples';
import { MarketSummaryCard } from '../..';

const meta = {
  title: 'Widgets/MarketSummaryCard',
  component: MarketSummaryCard,
  args: {
    title: 'Market overview',
    subtitle: 'Mini 500 · Simulated index',
    valueText: '5,842.47',
    direction: 'up',
    changeText: '+46.95 (+0.81%)',
    changeLabel: 'Up 46.95, 0.81% today',
    prices: samplePrices,
  },
} satisfies Meta<typeof MarketSummaryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Up: Story = {};
export const Down: Story = {
  args: {
    direction: 'down',
    changeText: '−32.10 (−0.55%)',
    changeLabel: 'Down 32.10, 0.55% today',
    prices: [...samplePrices].reverse(),
  },
};
export const Loading: Story = { args: { loading: true } };
export const Pressable: Story = {
  args: { onPress: () => {}, accessibilityLabel: 'Mini 500, 5,842.47, up 0.81%' },
};
export const Arabic: Story = {
  args: {
    title: 'نظرة على السوق',
    subtitle: 'Mini 500 · مؤشر تجريبي',
    changeLabel: 'ارتفاع 46.95، 0.81% اليوم',
  },
};
