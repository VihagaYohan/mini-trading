import { render, screen } from '@testing-library/react-native';
import { StockHeader, type StockHeaderProps } from '.';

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
  const { rerender } = await render(<StockHeader {...props} />);
  expect(screen.getByRole('header', { name: 'Apple Inc.' })).toBeTruthy();
  expect(screen.getByText('Today')).toBeTruthy();
  await rerender(<StockHeader {...props} staleLabel="Updated 14:32" />);
  expect(screen.getByText('Updated 14:32')).toBeTruthy();
  expect(screen.queryByText('Today')).toBeNull();
});

it('shows the company while the price loads', async () => {
  await render(<StockHeader {...props} loading />);
  expect(screen.getByText('Apple Inc.')).toBeTruthy();
  expect(screen.queryByText(/189/)).toBeNull();
});
