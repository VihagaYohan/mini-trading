import { fireEvent, render, screen } from '@testing-library/react-native';
import { GoogleSignInButton } from '.';

it('signs in once, and not again while it loads', async () => {
  const onPress = jest.fn();
  const button = (loading: boolean) => (
    <GoogleSignInButton label="Sign in with Google" onPress={onPress} loading={loading} />
  );
  const { rerender } = await render(button(false));
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in with Google' }));
  await rerender(button(true));
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in with Google' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});
