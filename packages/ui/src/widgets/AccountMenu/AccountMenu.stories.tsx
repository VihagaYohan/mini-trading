import type { Meta, StoryObj } from '@storybook/react-vite';
import { AccountMenu } from '../..';

// Signed in and signed out take different props, so each story renders its own.
const meta = {
  title: 'Widgets/AccountMenu',
  component: AccountMenu,
} satisfies Meta;

export default meta;
type Story = StoryObj;

const maya = { name: 'Maya Ali', email: 'maya@example.com', pictureUrl: null };
const noop = () => {};

export const SignedOut: Story = {
  render: () => (
    <AccountMenu
      accessibilityLabel="Account"
      user={null}
      guestTitle="Guest account"
      guestHint="Sign in to sync your watchlist"
      onSignIn={noop}
    />
  ),
};
export const SignedIn: Story = {
  render: () => (
    <AccountMenu
      accessibilityLabel="Account"
      user={maya}
      signOutLabel="Sign out"
      onSignOut={noop}
    />
  ),
};
export const SigningOut: Story = {
  render: () => (
    <AccountMenu
      accessibilityLabel="Account"
      user={maya}
      signOutLabel="Sign out"
      onSignOut={noop}
      busy
    />
  ),
};
export const Arabic: Story = {
  render: () => (
    <AccountMenu
      accessibilityLabel="الحساب"
      user={{ name: 'مايا علي', email: 'maya@example.com', pictureUrl: null }}
      signOutLabel="تسجيل الخروج"
      onSignOut={noop}
    />
  ),
};
export const ArabicSignedOut: Story = {
  render: () => (
    <AccountMenu
      accessibilityLabel="الحساب"
      user={null}
      guestTitle="حساب زائر"
      guestHint="سجّل الدخول لمزامنة المفضلة"
      onSignIn={noop}
    />
  ),
};
