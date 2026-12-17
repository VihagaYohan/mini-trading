import { fireEvent, render, screen } from '@testing-library/react-native';
import { EmptyState, ErrorState } from '.';

it.each(['card', 'page'] as const)(
  'says what is missing and what to do, as a %s',
  async (layout) => {
    const onPress = jest.fn();
    await render(
      <EmptyState
        icon="star"
        title="Your watchlist is empty"
        layout={layout}
        action={{ label: 'Open Market', onPress }}
        testID="state"
      />,
    );
    expect(screen.getByTestId('state')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Your watchlist is empty' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open Market' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  },
);

it('has a second way out of an error', async () => {
  const onPress = jest.fn();
  await render(<ErrorState title="Not loaded" secondaryAction={{ label: 'Back', onPress }} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});
