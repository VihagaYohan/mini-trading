import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { GoogleSignInButton } from '.';

afterEach(cleanup);

it('signs in once, and not again while it loads', async () => {
  const onPress = vi.fn();
  const button = (loading: boolean) => (
    <GoogleSignInButton label="Sign in with Google" onPress={onPress} loading={loading} />
  );
  const { rerender } = render(button(false));
  await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));
  rerender(button(true));
  await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});
