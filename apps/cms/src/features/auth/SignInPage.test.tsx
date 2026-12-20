import { ApiError, type AuthClient } from '@mini/core/auth';
import { ThemeProvider } from '@sarwa/ui';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { SignInPage } from './SignInPage';

vi.mock('@/config', () => ({
  cmsConfig: { apiUrl: 'http://api.test', googleClientId: undefined, localAuthEnabled: true },
}));

function setup(signInLocal: AuthClient['signInLocal']) {
  render(
    <ThemeProvider theme="light" language="en">
      <SignInPage auth={{ signInLocal } as AuthClient} />
    </ThemeProvider>,
  );
}

afterEach(cleanup);

it('sends the admin password with the local sign-in', async () => {
  const signInLocal = vi.fn().mockResolvedValue(undefined);
  setup(signInLocal);
  await userEvent.type(screen.getByLabelText('Admin password'), 'a demo password{Enter}');
  expect(signInLocal).toHaveBeenCalledWith('a demo password');
});

it('signs in without a password in local development', async () => {
  const signInLocal = vi.fn().mockResolvedValue(undefined);
  setup(signInLocal);
  await userEvent.click(screen.getByRole('button', { name: 'Continue as admin' }));
  expect(signInLocal).toHaveBeenCalledWith(undefined);
});

it('says when the password is wrong', async () => {
  setup(vi.fn().mockRejectedValue(new ApiError('http', 401)));
  await userEvent.click(screen.getByRole('button', { name: 'Continue as admin' }));
  expect((await screen.findByRole('alert')).textContent).toContain('Wrong admin password');
});
