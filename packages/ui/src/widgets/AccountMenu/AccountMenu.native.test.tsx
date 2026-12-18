import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { AccountMenu } from '.';

const maya = { name: 'Maya Ali', email: 'maya@example.com', pictureUrl: null };

it('lets a guest open the sign-in', async () => {
  const onSignIn = jest.fn();
  await render(
    <AccountMenu
      accessibilityLabel="Account"
      user={null}
      guestTitle="Guest account"
      guestHint="Sign in to sync your watchlist"
      onSignIn={onSignIn}
    />,
  );
  expect(screen.getByLabelText('Account')).toHaveProp('accessibilityRole', 'list');
  await fireEvent.press(screen.getByRole('button', { name: /Guest account/ }));
  expect(onSignIn).toHaveBeenCalledTimes(1);
});

it('shows who is signed in and signs out, but not while busy', async () => {
  const onSignOut = jest.fn();
  const view = await render(
    <AccountMenu
      accessibilityLabel="Account"
      user={maya}
      signOutLabel="Sign out"
      onSignOut={onSignOut}
    />,
  );
  expect(screen.getByText('Maya Ali')).toBeOnTheScreen();
  expect(screen.getByText('maya@example.com')).toBeOnTheScreen();
  expect(screen.getAllByRole('button')).toHaveLength(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
  expect(onSignOut).toHaveBeenCalledTimes(1);

  await view.rerender(
    <AccountMenu
      accessibilityLabel="Account"
      user={maya}
      signOutLabel="Sign out"
      onSignOut={onSignOut}
      busy
    />,
  );
  const button = screen.getByRole('button', { name: 'Sign out' });
  expect(button).toBeBusy();
  expect(button).not.toBeDisabled();
  // userEvent, not fireEvent: fireEvent would find the handler of AccountMenu itself.
  await userEvent.setup().press(button);
  expect(onSignOut).toHaveBeenCalledTimes(1);
});
