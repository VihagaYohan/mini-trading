import { fireEvent, render, screen } from '@testing-library/react-native';
import { StockList } from '.';
import { rowsOf, sampleError, sampleRows } from '../samples';

const props = {
  accessibilityLabel: 'Your watchlist',
  loadingLabel: 'Loading',
  ...rowsOf(sampleRows, 'list'),
  testID: 'list',
};

it('lists the stocks and opens one on press', async () => {
  const onPress = jest.fn();
  await render(<StockList {...props} {...rowsOf([{ ...sampleRows[0]!, onPress }], 'list')} />);
  await fireEvent.press(screen.getByTestId('list-AAPL'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('shows an error with a retry instead of the rows', async () => {
  const onRetry = jest.fn();
  await render(<StockList {...props} error={{ ...sampleError, onRetry }} />);
  await fireEvent.press(screen.getByRole('button', { name: sampleError.retryLabel }));
  expect(onRetry).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('AAPL')).toBeNull();
});
