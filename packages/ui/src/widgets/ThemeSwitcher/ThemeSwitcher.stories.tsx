import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemeSwitcher } from '../..';

const meta = {
  title: 'Widgets/ThemeSwitcher',
  component: ThemeSwitcher,
  args: {
    accessibilityLabel: 'Theme',
    labels: { light: 'Light', dark: 'Dark', system: 'System' },
    value: 'system',
    onChange: () => {},
  },
} satisfies Meta<typeof ThemeSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const System: Story = {};
export const Dark: Story = { args: { value: 'dark' } };
export const Arabic: Story = {
  args: { accessibilityLabel: 'المظهر', labels: { light: 'فاتح', dark: 'داكن', system: 'النظام' } },
};
