import type { Meta, StoryObj } from '@storybook/react-vite';
import { PromoCard, Stack } from '../..';

const meta = {
  title: 'CMS/PromoCard',
  component: PromoCard,
  args: {
    title: 'Keep your watchlist in sync',
    ctaLabel: 'Sign in with Google',
    tone: 'brand',
    onPress: () => {},
  },
} satisfies Meta<typeof PromoCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Brand: Story = {};

export const Tones: Story = {
  render: () => (
    <Stack gap={16}>
      <PromoCard
        tone="neutral"
        title="Prices are simulated · الأسعار للمحاكاة"
        body="Nothing here is investment advice."
        action={{ label: 'Learn more', onPress: () => {} }}
      />
      <PromoCard
        tone="accent"
        title="New: price alerts"
        body="Get told when a stock crosses a price."
        onPress={() => {}}
        ctaLabel="Try it"
      />
      <PromoCard
        tone="brand"
        title="مزامنة قائمة المتابعة"
        ctaLabel="سجّل الدخول باستخدام Google"
        onPress={() => {}}
      />
    </Stack>
  ),
};

/** An action on the green card becomes the card's call to action: a button would not stand out. */
export const BrandWithAction: Story = {
  render: () => (
    <PromoCard
      tone="brand"
      title="Keep your watchlist in sync · زامن قائمة المتابعة"
      body="On every device."
      action={{ label: 'Sign in with Google', onPress: () => {} }}
    />
  ),
};
