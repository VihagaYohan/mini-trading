import { lightTheme } from '@sarwa/tokens';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StockRow, type StockRowProps } from '.';

const props: StockRowProps = {
  symbol: 'AAPL',
  name: 'Apple Inc.',
  price: 189.2,
  priceText: '$189.20',
  direction: 'up',
  changeText: '+1.20%',
  accessibilityLabel: 'Apple Inc., $189.20, up 1.20%',
  onPress: () => {},
};

it('is one sentence for screen readers, with the star apart', async () => {
  const onPress = jest.fn();
  const onToggle = jest.fn();
  const star = { saved: false, onToggle, accessibilityLabel: 'Save AAPL' };
  await render(<StockRow {...props} onPress={onPress} star={star} />);
  await fireEvent.press(screen.getByLabelText('Save AAPL'));
  expect(onToggle).toHaveBeenCalledTimes(1);
  expect(onPress).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: props.accessibilityLabel }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('flashes when its price moves, but not when the row shows another stock', async () => {
  // Prices are isolated left to right, so the text has invisible marks around it.
  const background = (text: RegExp) => screen.getByText(text).parent;
  const { rerender } = await render(<StockRow {...props} />);
  expect(background(/\$189\.20/)).toHaveStyle({ backgroundColor: 'transparent' });
  await rerender(<StockRow {...props} price={188} priceText="$188.00" />);
  expect(background(/\$188\.00/)).toHaveStyle({
    backgroundColor: lightTheme.color.priceFlashDown,
  });
  // A FlatList reuses its rows: this one now shows another stock.
  await rerender(
    <StockRow {...props} symbol="MSFT" name="Microsoft" price={410} priceText="$410.00" />,
  );
  expect(background(/\$410\.00/)).toHaveStyle({ backgroundColor: 'transparent' });
});

it('does not show the change of an old price', async () => {
  const { rerender } = await render(<StockRow {...props} />);
  expect(screen.queryAllByText(/1\.20%/)).not.toHaveLength(0);
  await rerender(<StockRow {...props} stale />);
  expect(screen.queryAllByText(/1\.20%/)).toHaveLength(0);
});
