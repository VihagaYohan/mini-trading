import { fireEvent, render, screen } from '@testing-library/react-native';
import { WatchlistStar } from './WatchlistStar.native';

it('is a toggle with a touch area of 44', async () => {
  const onToggle = jest.fn();
  await render(<WatchlistStar saved onToggle={onToggle} accessibilityLabel="AAPL" testID="star" />);
  const star = screen.getByTestId('star');
  expect(star).toHaveStyle({ width: 44, height: 44 });
  expect(star.props.accessibilityState.checked).toBe(true);
  await fireEvent.press(star);
  expect(onToggle).toHaveBeenCalledTimes(1);
});

it('keeps its name and tells screen readers when the stock is not saved', async () => {
  await render(<WatchlistStar saved={false} onToggle={jest.fn()} accessibilityLabel="AAPL" />);
  const star = screen.getByRole('togglebutton', { name: 'AAPL' });
  expect(star.props.accessibilityState.checked).toBe(false);
});

it('does nothing while disabled, and says so', async () => {
  const onToggle = jest.fn();
  await render(
    <WatchlistStar saved onToggle={onToggle} accessibilityLabel="AAPL" disabled testID="star" />,
  );
  const star = screen.getByTestId('star');
  expect(star).toBeDisabled();
  expect(star.props.accessibilityState.checked).toBe(true);
  await fireEvent.press(star);
  expect(onToggle).not.toHaveBeenCalled();
});
