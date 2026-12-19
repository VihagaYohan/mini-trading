import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Stack } from '../..';

const meta = {
  title: 'Primitives/Button',
  component: Button,
  args: { label: 'Open Market · افتح السوق' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack direction="row" gap={12} wrap>
      <Button label="Retry · إعادة المحاولة" />
      <Button variant="secondary" label="Not now · ليس الآن" />
      <Button variant="ghost" label="Cancel · إلغاء" />
      <Button variant="destructive" label="Discard · تجاهل" />
      <Button variant="link" label="See all · عرض الكل" />
    </Stack>
  ),
};

export const Sizes: Story = {
  render: () => (
    <Stack direction="row" gap={12} align="center" wrap>
      <Button size="sm" label="Small · صغير" />
      <Button size="md" label="Medium · متوسط" />
      <Button size="lg" label="Large · كبير" />
    </Stack>
  ),
};

export const WithIcon: Story = { args: { icon: 'refresh', label: 'Retry · إعادة المحاولة' } };
export const Disabled: Story = { args: { disabled: true } };
export const Loading: Story = { args: { loading: true } };
export const Link: Story = { args: { href: '#market' } };

export const FullWidth: Story = {
  render: () => (
    <Stack gap={12}>
      <Button label="Turn on alerts · تفعيل التنبيهات" />
      <Button variant="secondary" label="Not now · ليس الآن" />
    </Stack>
  ),
};
