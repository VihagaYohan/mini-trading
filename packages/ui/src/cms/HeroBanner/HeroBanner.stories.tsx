import type { Meta, StoryObj } from '@storybook/react-vite';
import { HeroBanner } from '../..';

const meta = {
  title: 'CMS/HeroBanner',
  component: HeroBanner,
  args: {
    title: 'Investing basics',
    body: 'Follow a few companies and see how their prices change through the day.',
    action: { label: 'Browse markets', onPress: () => {} },
  },
} satisfies Meta<typeof HeroBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Arabic: Story = {
  args: {
    title: 'أساسيات الاستثمار',
    body: 'تابع بعض الشركات وشاهد كيف تتغير أسعارها خلال اليوم.',
    action: { label: 'تصفح الأسواق', onPress: () => {} },
  },
};

export const TitleOnly: Story = { args: { body: undefined, action: undefined } };
