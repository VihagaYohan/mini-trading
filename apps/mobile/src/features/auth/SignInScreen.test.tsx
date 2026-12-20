import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@mini/core/auth';
import { ThemeProvider, ToastProvider } from '@sarwa/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, expect, it, jest } from '@jest/globals';

import { SignInScreen } from './SignInScreen';

const DEMO = { email: 'demo@example.com', password: 'MiniTrade-Demo-2026' };
const mockUser = {
  id: '00000000-0000-4000-8000-000000000002',
  email: DEMO.email,
  name: 'Demo Reviewer',
  pictureUrl: null,
  role: 'user' as const,
};

const mockBack = jest.fn();
const mockSignInDemo = jest.fn<(email: string, password: string) => Promise<void>>();
const mockMerge = jest.fn<() => Promise<{ items: never[]; added: number }>>();
let mockSignedIn = false;

jest.mock('@mini/core/size', () => ({ useSizeClass: () => 'compact' }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, canGoBack: () => true, replace: jest.fn() }),
}));
jest.mock('@/providers/analytics', () => ({ useAnalytics: () => ({ track: jest.fn() }) }));
jest.mock('@/providers/i18n', () => ({
  useAppI18n: () => ({
    locale: 'en',
    t: (key: string, values?: Record<string, string | number>) =>
      values ? `${key} ${Object.values(values).join(' ')}` : key,
  }),
}));
jest.mock('@/providers/session', () => ({
  useAuth: () => ({
    signInDemo: mockSignInDemo,
    getState: () =>
      mockSignedIn ? { status: 'signed_in', user: mockUser } : { status: 'guest', user: null },
  }),
}));
jest.mock('@/providers/watchlist', () => ({
  useWatchlistClient: () => ({ mergeGuestWatchlist: mockMerge }),
}));

function renderScreen(demoAccount: typeof DEMO | null = DEMO) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider theme="light" language="en">
        <ToastProvider closeLabel="common.close">
          <SignInScreen demoAccount={demoAccount} />
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mockBack.mockClear();
  mockSignedIn = false;
  mockSignInDemo.mockReset().mockImplementation(async () => {
    mockSignedIn = true;
  });
  mockMerge.mockReset().mockResolvedValue({ items: [], added: 0 });
});

it('fills in the demo account, signs in, merges guest stars and closes', async () => {
  mockMerge.mockResolvedValue({ items: [], added: 3 });
  await renderScreen();
  expect(screen.getByText(/demo@example\.com/)).toBeTruthy();

  await fireEvent.press(screen.getByText('auth.useDemo'));
  await fireEvent.press(screen.getByTestId('sign-in-submit'));

  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(mockSignInDemo).toHaveBeenCalledWith(DEMO.email, DEMO.password);
  expect(mockMerge).toHaveBeenCalledTimes(1);
  expect(await screen.findByText('auth.signedInAs Demo Reviewer. auth.merged 3')).toBeTruthy();
});

it('says the email or password is wrong on a 401 and stays open', async () => {
  mockSignInDemo.mockRejectedValue(new ApiError('http', 401));
  await renderScreen();
  await fireEvent.changeText(screen.getByLabelText('auth.email'), DEMO.email);
  await fireEvent.changeText(screen.getByLabelText('auth.password'), 'wrong-password');
  await fireEvent.press(screen.getByTestId('sign-in-submit'));

  expect(await screen.findByText('auth.wrongCredentials')).toBeTruthy();
  expect(mockMerge).not.toHaveBeenCalled();
  expect(mockBack).not.toHaveBeenCalled();
});

it('explains rate limits and outages', async () => {
  mockSignInDemo.mockRejectedValueOnce(new ApiError('http', 429));
  mockSignInDemo.mockRejectedValueOnce(new ApiError('network'));
  await renderScreen();
  await fireEvent.press(screen.getByText('auth.useDemo'));

  await fireEvent.press(screen.getByTestId('sign-in-submit'));
  expect(await screen.findByText('auth.tooManyAttempts')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('sign-in-submit'));
  expect(await screen.findByText('auth.unavailable')).toBeTruthy();
});

it('asks for both fields before calling the API', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByTestId('sign-in-submit'));
  expect(screen.getByText('auth.wrongCredentials')).toBeTruthy();
  expect(mockSignInDemo).not.toHaveBeenCalled();
});

it('still signs in when merging the guest list fails', async () => {
  mockMerge.mockRejectedValue(new ApiError('network'));
  await renderScreen();
  await fireEvent.press(screen.getByText('auth.useDemo'));
  await fireEvent.press(screen.getByTestId('sign-in-submit'));
  await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  expect(await screen.findByText('auth.signedInAs Demo Reviewer')).toBeTruthy();
});

it('hides the demo box without a demo account and lets guests leave', async () => {
  await renderScreen(null);
  expect(screen.queryByTestId('sign-in-demo')).toBeNull();
  await fireEvent.press(screen.getByText('auth.continueAsGuest'));
  expect(mockBack).toHaveBeenCalledTimes(1);
});
