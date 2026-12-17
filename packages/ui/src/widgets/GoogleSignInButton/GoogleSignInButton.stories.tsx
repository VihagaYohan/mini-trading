import type { Meta, StoryObj } from '@storybook/react-vite';
import { GoogleSignInButton } from '../..';

const meta = {
  title: 'Widgets/GoogleSignInButton',
  component: GoogleSignInButton,
  args: { label: 'Sign in with Google', onPress: () => {} },
} satisfies Meta<typeof GoogleSignInButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Arabic: Story = { args: { label: 'تسجيل الدخول باستخدام Google' } };
export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { disabled: true } };
