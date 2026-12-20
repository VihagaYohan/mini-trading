import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { StockRow, type StockRowProps } from '.';

afterEach(cleanup);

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
  const onPress = vi.fn();
  const onToggle = vi.fn();
  const star = { saved: false, onToggle, accessibilityLabel: 'Save AAPL' };
  render(<StockRow {...props} onPress={onPress} star={star} />);
  await userEvent.click(screen.getByRole('button', { name: 'Save AAPL' }));
  expect(onToggle).toHaveBeenCalledTimes(1);
  expect(onPress).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: props.accessibilityLabel }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('flashes when its price moves, but not when the row shows another stock', () => {
  // The price is in a `bdi`, inside its `Text`, inside the background that flashes.
  const flash = (text: string) =>
    /price-flash-(up|down)/.exec(
      screen.getByText(text).closest('bdi')!.parentElement!.parentElement!.className,
    )?.[1];
  const { rerender } = render(<StockRow {...props} />);
  expect(flash('$189.20')).toBeUndefined();
  rerender(<StockRow {...props} price={188} priceText="$188.00" />);
  expect(flash('$188.00')).toBe('down');
  // A list that reuses its rows gives this one to another stock.
  rerender(<StockRow {...props} symbol="MSFT" name="Microsoft" price={410} priceText="$410.00" />);
  expect(flash('$410.00')).toBeUndefined();
});

it('is a link when it has an address', async () => {
  const onPress = vi.fn();
  render(<StockRow {...props} href="/stocks/AAPL" onPress={onPress} />);
  const link = screen.getByRole('link', { name: props.accessibilityLabel });
  expect(link.getAttribute('href')).toBe('/stocks/AAPL');
  await userEvent.click(link);
  expect(onPress).toHaveBeenCalledOnce();
});

it('does not show the change of an old price', async () => {
  const { rerender } = render(<StockRow {...props} />);
  expect(screen.queryAllByText(/1\.20%/)).not.toHaveLength(0);
  rerender(<StockRow {...props} stale />);
  expect(screen.queryAllByText(/1\.20%/)).toHaveLength(0);
});

it('the table layout shows the change in points and in percent, in columns', () => {
  render(<StockRow {...props} layout="table" changeAbsText="+2.24" />);
  expect(screen.getByText('+2.24')).toBeTruthy();
  expect(screen.getByText(props.changeText)).toBeTruthy();
});
