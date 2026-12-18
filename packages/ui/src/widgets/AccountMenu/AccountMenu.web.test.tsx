import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { AccountMenu } from '.';

afterEach(cleanup);

const maya = { name: 'Maya Ali', email: 'maya@example.com', pictureUrl: null };

it('lets a guest open the sign-in', async () => {
  const onSignIn = vi.fn();
  render(
    <AccountMenu
      accessibilityLabel="Account"
      user={null}
      guestTitle="Guest account"
      guestHint="Sign in to sync your watchlist"
      onSignIn={onSignIn}
    />,
  );
  expect(screen.getByRole('list', { name: 'Account' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: /Guest account/ }));
  expect(onSignIn).toHaveBeenCalledOnce();
});

it('shows who is signed in, with initials, and signs out', async () => {
  const onSignOut = vi.fn();
  render(
    <AccountMenu
      accessibilityLabel="Account"
      user={maya}
      signOutLabel="Sign out"
      onSignOut={onSignOut}
    />,
  );
  expect(screen.getByText('Maya Ali')).toBeTruthy();
  expect(screen.getByText('maya@example.com')).toBeTruthy();
  expect(screen.getByText('MA')).toBeTruthy();
  // The person's row is information, not a button.
  expect(screen.getAllByRole('button')).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  expect(onSignOut).toHaveBeenCalledOnce();
});

it('keeps the focus and says that it works while busy, without a second press', async () => {
  const onSignOut = vi.fn();
  render(
    <AccountMenu
      accessibilityLabel="Account"
      user={maya}
      signOutLabel="Sign out"
      onSignOut={onSignOut}
      busy
    />,
  );
  const button = screen.getByRole('button', { name: 'Sign out' });
  expect(button.hasAttribute('disabled')).toBe(false);
  expect(button.getAttribute('aria-busy')).toBe('true');
  await userEvent.click(button);
  expect(onSignOut).not.toHaveBeenCalled();
});
