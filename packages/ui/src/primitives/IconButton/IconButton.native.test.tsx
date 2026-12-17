import { fireEvent, render, screen } from '@testing-library/react-native';
import { IconButton } from './IconButton.native';

it('has a name, a touch area of 44, and calls onPress', async () => {
  const onPress = jest.fn();
  await render(<IconButton icon="search" accessibilityLabel="Search" onPress={onPress} />);
  const button = screen.getByRole('button', { name: 'Search' });
  expect(button).toHaveStyle({ width: 44, height: 44 });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('says whether a toggle is on', async () => {
  await render(<IconButton icon="star" accessibilityLabel="Saved" pressed testID="toggle" />);
  const toggle = screen.getByTestId('toggle');
  expect(toggle.props.accessibilityRole).toBe('togglebutton');
  expect(toggle.props.accessibilityState.checked).toBe(true);
});
