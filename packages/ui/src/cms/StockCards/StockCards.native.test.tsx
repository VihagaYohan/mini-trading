import { fireEvent, render, screen } from '@testing-library/react-native';
import { StockCards } from '.';
import { cardsOf, sampleCards } from '../samples';

const props = {
  accessibilityLabel: 'Stocks to explore',
  loadingLabel: 'Loading',
  ...cardsOf(sampleCards, 'cards'),
  testID: 'cards',
};

it('scrolls sideways by default and wraps into a grid with columns', async () => {
  await render(<StockCards {...props} />);
  expect(screen.getByTestId('cards-row')).toBeOnTheScreen();
  await render(<StockCards {...props} columns={3} />);
  expect(screen.getByTestId('cards-grid')).toBeOnTheScreen();
});

it('opens a stock from its card', async () => {
  const onPress = jest.fn();
  await render(<StockCards {...props} {...cardsOf([{ ...sampleCards[0]!, onPress }], 'cards')} />);
  await fireEvent.press(screen.getByRole('button', { name: sampleCards[0]!.accessibilityLabel }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('says its name and "Loading" once while the skeletons show', async () => {
  await render(<StockCards {...props} loading />);
  expect(screen.getByRole('list', { name: 'Stocks to explore, Loading' })).toBeOnTheScreen();
});
