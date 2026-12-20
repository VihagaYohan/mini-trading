import { ApiError } from '@mini/core/auth';
import { ThemeProvider } from '@sarwa/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { SignInDialog } from './SignInDialog';

const auth = vi.hoisted(() => ({ signInDemo: vi.fn() }));
const watchlist = vi.hoisted(() => ({ mergeGuestWatchlist: vi.fn() }));

vi.mock('@/providers/auth', () => ({ useAuth: () => auth }));
vi.mock('@/providers/watchlist', () => ({ useWatchlistClient: () => watchlist }));
vi.mock('@/providers/i18n', () => ({ useAppI18n: () => ({ t: (key: string) => key }) }));

const demo = { email: 'demo@example.com', password: 'MiniTrade-Demo-2026' };

afterEach(() => {
  cleanup();
  auth.signInDemo.mockReset();
  watchlist.mergeGuestWatchlist.mockReset();
});

function renderDialog(demoAccount: typeof demo | null = demo) {
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider theme="light" language="en">
        <SignInDialog open onClose={onClose} demoAccount={demoAccount} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return { onClose };
}

function input(testID: string) {
  const element = screen.getByTestId(testID);
  return (
    element instanceof HTMLInputElement ? element : element.querySelector('input')
  ) as HTMLInputElement;
}
const field = input;
const passwordField = () => input('sign-in-password');
const submit = () => fireEvent.click(screen.getByText('auth.signIn'));

it('shows the demo account, fills it in, signs in and merges the guest watchlist', async () => {
  auth.signInDemo.mockResolvedValue(undefined);
  watchlist.mergeGuestWatchlist.mockResolvedValue({ items: [], added: 0 });
  const { onClose } = renderDialog();

  expect(screen.getByTestId('sign-in-demo').textContent).toContain('demo@example.com');
  expect(screen.getByTestId('sign-in-demo').textContent).toContain('MiniTrade-Demo-2026');
  fireEvent.click(screen.getByText('auth.useDemo'));
  expect(field('sign-in-email').value).toBe('demo@example.com');
  expect(passwordField().value).toBe('MiniTrade-Demo-2026');

  submit();
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(auth.signInDemo).toHaveBeenCalledWith('demo@example.com', 'MiniTrade-Demo-2026');
  expect(watchlist.mergeGuestWatchlist).toHaveBeenCalledOnce();
});

it('says when the email or password is wrong, and stays open', async () => {
  auth.signInDemo.mockRejectedValue(new ApiError('http', 401));
  const { onClose } = renderDialog(null);

  expect(screen.queryByTestId('sign-in-demo')).toBeNull();
  fireEvent.change(field('sign-in-email'), { target: { value: 'demo@example.com' } });
  fireEvent.change(passwordField(), { target: { value: 'wrong' } });
  submit();

  expect(await screen.findByText('auth.wrongCredentials')).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
  expect(watchlist.mergeGuestWatchlist).not.toHaveBeenCalled();
});

it('explains a rate limit and an unreachable API', async () => {
  auth.signInDemo.mockRejectedValueOnce(new ApiError('http', 429));
  auth.signInDemo.mockRejectedValueOnce(new ApiError('network'));
  renderDialog();
  fireEvent.click(screen.getByText('auth.useDemo'));

  submit();
  expect(await screen.findByText('auth.tooManyAttempts')).toBeTruthy();
  submit();
  expect(await screen.findByText('auth.unavailable')).toBeTruthy();
});
