import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { KeyStats } from '.';
import { rangePosition } from './KeyStats.types';

afterEach(cleanup);

it('shows values with their labels, and only the labels while loading', async () => {
  const range = { low: 10, high: 20, current: 15, accessibilityLabel: 'Day range' };
  const stats = (loading: boolean) => (
    <KeyStats items={[{ label: 'Open', value: '$187.10' }]} range={range} loading={loading} />
  );
  const { rerender } = render(stats(false));
  expect(screen.getByText(/187\.10/)).toBeTruthy();
  expect(screen.getByLabelText('Day range')).toBeTruthy();
  rerender(stats(true));
  expect(screen.getByText('Open')).toBeTruthy();
  expect(screen.queryByText(/187\.10/)).toBeNull();
});

it('keeps the price inside of the bar', () => {
  const at = (current: number, high = 20) =>
    rangePosition({ low: 10, high, current, accessibilityLabel: '' });
  expect([at(15), at(5), at(25), at(10, 10)]).toEqual([0.5, 0, 1, 0.5]);
});
