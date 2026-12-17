import type { Meta, StoryObj } from '@storybook/react-vite';
import { KeyStats } from '../..';

const meta = {
  title: 'Widgets/KeyStats',
  component: KeyStats,
  args: {
    items: [
      { label: 'Open · الافتتاح', value: '$187.10' },
      { label: 'Previous close · الإغلاق السابق', value: '$186.96' },
      { label: 'Day high · الأعلى', value: '$189.74' },
      { label: 'Day low · الأدنى', value: '$186.52' },
      { label: 'Volume · الحجم', value: '42.6M' },
    ],
    range: { low: 186.52, high: 189.74, current: 189.2, accessibilityLabel: 'Day range' },
  },
} satisfies Meta<typeof KeyStats>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = { args: { loading: true } };
