import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SplitView } from '.';

afterEach(cleanup);

const props = {
  list: <p>List</p>,
  listLabel: 'Stocks',
  detailLabel: 'Stock details',
  empty: { title: 'Select a stock', body: 'Choose a company.' },
};

it('names both panes and asks for a choice while nothing is open', () => {
  render(<SplitView {...props} />);
  expect(screen.getByRole('region', { name: 'Stocks' }).textContent).toBe('List');
  expect(screen.getByRole('region', { name: 'Stock details' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Select a stock' })).toBeTruthy();
});

it('shows the open item in place of the message', () => {
  render(<SplitView {...props} detail={<p>Apple</p>} />);
  expect(screen.getByRole('region', { name: 'Stock details' }).textContent).toBe('Apple');
  expect(screen.queryByText('Select a stock')).toBeNull();
});
