import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { StockHeader, type StockHeaderProps } from '.';

afterEach(cleanup);

const props: StockHeaderProps = {
  symbol: 'AAPL',
  name: 'Apple Inc.',
  exchange: 'NASDAQ',
  price: 189.2,
  priceText: '$189.20',
  direction: 'up',
  changeText: '+1.20%',
  periodLabel: 'Today',
  testID: 'header',
};

it('names the page, and shows how old the price is in place of the change', async () => {
  const { rerender } = render(<StockHeader {...props} />);
  expect(screen.getByRole('heading', { name: 'Apple Inc.' })).toBeTruthy();
  expect(screen.getByText('Today')).toBeTruthy();
  rerender(<StockHeader {...props} staleLabel="Updated 14:32" />);
  expect(screen.getByText('Updated 14:32')).toBeTruthy();
  expect(screen.queryByText('Today')).toBeNull();
});

it('shows the company while the price loads', async () => {
  render(<StockHeader {...props} loading />);
  expect(screen.getByText('Apple Inc.')).toBeTruthy();
  expect(screen.queryByText(/189/)).toBeNull();
});
