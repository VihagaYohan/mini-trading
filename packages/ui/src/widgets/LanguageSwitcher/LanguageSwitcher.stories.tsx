import type { Meta, StoryObj } from '@storybook/react-vite';
import { LanguageSwitcher } from '../..';

const meta = {
  title: 'Widgets/LanguageSwitcher',
  component: LanguageSwitcher,
  args: { accessibilityLabel: 'Language', value: 'en', onChange: () => {} },
} satisfies Meta<typeof LanguageSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Arabic: Story = { args: { value: 'ar' } };
export const Switching: Story = { args: { switching: true } };
