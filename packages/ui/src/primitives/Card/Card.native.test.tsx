import { lightTheme } from '@sarwa/tokens';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from '../Text/Text.native';
import { Card, pressedCardStyle } from './Card.native';

it('only groups its content by default', async () => {
  await render(
    <Card>
      <Text>Summary</Text>
    </Card>,
  );
  expect(screen.getByText('Summary')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});

it('can be pressed as a whole', async () => {
  const onPress = jest.fn();
  await render(<Card onPress={onPress} accessibilityLabel="Open Apple" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Open Apple' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('fills itself with the brand colour', async () => {
  await render(<Card variant="brand" testID="card" />);
  expect(screen.getByTestId('card')).toHaveStyle({
    backgroundColor: lightTheme.color.brandSurface,
    borderColor: 'transparent',
  });
});

it.each([
  ['dims a brand card', 'brand', { opacity: 0.85 }],
  ['outlines any other card', 'flat', { borderColor: lightTheme.color.borderStrong }],
] as const)('%s while it is pressed', (_, variant, style) => {
  expect(pressedCardStyle(variant, lightTheme.color)).toEqual(style);
});
