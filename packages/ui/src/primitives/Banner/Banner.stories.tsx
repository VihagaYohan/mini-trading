import type { Meta, StoryObj } from '@storybook/react-vite';
import { Banner, Stack } from '../..';

const meta = {
  title: 'Primitives/Banner',
  component: Banner,
  args: { message: 'Prices are simulated. · الأسعار للمحاكاة فقط.' },
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Tones: Story = {
  render: () => (
    <Stack gap={12}>
      <Banner message="The market opens at 9:30. · يفتح السوق الساعة ٩:٣٠." icon="clock" />
      <Banner tone="success" message="Version 7 is live. · النسخة ٧ منشورة." />
      <Banner tone="warning" message="You have unsaved changes. · لديك تغييرات غير محفوظة." />
      <Banner tone="danger" message="Prices could not be loaded. · تعذر تحميل الأسعار." />
    </Stack>
  ),
};

export const WithActions: Story = {
  args: {
    tone: 'warning',
    icon: 'wifiOff',
    message: 'You are offline. Prices are from 10:42. · أنت غير متصل. الأسعار من ١٠:٤٢.',
    action: { label: 'Retry · أعد', onPress: () => {} },
    onDismiss: () => {},
    dismissLabel: 'Hide',
  },
};
