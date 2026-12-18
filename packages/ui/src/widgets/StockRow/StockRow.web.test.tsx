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

it('does not show the change of an old price', async () => {
  const { rerender } = render(<StockRow {...props} />);
  expect(screen.queryAllByText(/1\.20%/)).not.toHaveLength(0);
  rerender(<StockRow {...props} stale />);
  expect(screen.queryAllByText(/1\.20%/)).toHaveLength(0);
});
