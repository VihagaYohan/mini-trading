import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmptyState, ErrorState } from '../..';

const open = () => {};

const meta = {
  title: 'Primitives/EmptyState',
  component: EmptyState,
  args: {
    icon: 'star',
    title: 'Your watchlist is empty · قائمتك فارغة',
    body: 'Save a stock to follow its price here. · احفظ سهما لمتابعة سعره هنا.',
    action: { label: 'Open Market · افتح السوق', onPress: open },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Page: Story = { args: { layout: 'page' } };
export const WithoutAction: Story = {
  args: { icon: 'noResults', title: 'No results · لا نتائج', action: undefined },
};

export const Failed: Story = {
  render: () => (
    <ErrorState
      title="Prices could not be loaded · تعذر تحميل الأسعار"
      body="Check your connection and try again. · تحقق من اتصالك وحاول مرة أخرى."
      action={{ label: 'Retry · أعد المحاولة', onPress: open }}
      secondaryAction={{ label: 'Back to Home · الرئيسية', onPress: open }}
    />
  ),
};
