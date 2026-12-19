import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { StockList } from '.';
import { rowsOf, sampleError, sampleRows } from '../samples';

afterEach(cleanup);

const props = {
  accessibilityLabel: 'Your watchlist',
  loadingLabel: 'Loading',
  ...rowsOf(sampleRows, 'list'),
  testID: 'list',
};

it('lists the stocks under their heading', () => {
  render(<StockList {...props} header={{ title: 'Your watchlist' }} />);
  expect(screen.getByRole('heading', { name: 'Your watchlist' })).toBeTruthy();
  expect(screen.getByRole('list', { name: 'Your watchlist' }).children).toHaveLength(3);
});

it('keeps its rows while loading, so the page does not jump', () => {
  render(<StockList {...props} loading loadingRows={2} />);
  expect(screen.getByTestId('list-loading').children).toHaveLength(2);
  expect(screen.queryByText('AAPL')).toBeNull();
});

it('shows an error in its place, with a retry', async () => {
  const onRetry = vi.fn();
  render(<StockList {...props} error={{ ...sampleError, onRetry }} />);
  await userEvent.click(screen.getByRole('button', { name: sampleError.retryLabel }));
  expect(onRetry).toHaveBeenCalledOnce();
  expect(screen.queryByText('AAPL')).toBeNull();
});

it('shows its empty state, or takes no room without one', () => {
  const { container, rerender } = render(<StockList {...props} {...rowsOf([], 'list')} />);
  expect(container.childElementCount).toBe(0);
  rerender(<StockList {...props} {...rowsOf([], 'list')} empty={{ title: 'No stocks yet' }} />);
  expect(screen.getByText('No stocks yet')).toBeTruthy();
});
