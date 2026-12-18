import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { MarketSummaryCard } from '.';

afterEach(cleanup);

const props = {
  title: 'Market overview',
  subtitle: 'Mini 500 · Simulated index',
  valueText: '5,842.47',
  direction: 'down' as const,
  changeText: '−32.10 (−0.55%)',
  changeLabel: 'Down 32.10, 0.55% today',
  prices: [3, 2, 1],
};

it('shows the value and the change with an arrow, read without the arrow', () => {
  render(<MarketSummaryCard {...props} testID="card" />);
  expect(screen.getByRole('heading', { name: 'Market overview' })).toBeTruthy();
  expect(screen.getByText('5,842.47')).toBeTruthy();
  // The arrow is shown; screen readers get the text without it.
  expect(screen.getByText('Down 32.10, 0.55% today').className).toContain('ui:sr-only');
  expect(
    screen.getAllByText((_, node) => node?.textContent === '▼\u00a0−32.10 (−0.55%)').length,
  ).toBeGreaterThan(0);
  expect(screen.getByText('Mini 500 · Simulated index')).toBeTruthy();
  expect(screen.getByTestId('card').classList).toContain('ui:bg-brand-surface');
  expect(screen.queryByRole('button')).toBeNull();
});

it('keeps its place while it loads', () => {
  render(<MarketSummaryCard {...props} loading testID="card" />);
  expect(screen.queryByText('5,842.47')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Market overview' })).toBeTruthy();
  expect(screen.getByTestId('card-line').querySelector('path')).toBeNull();
});

it('is one button when it leads somewhere', async () => {
  const onPress = vi.fn();
  render(
    <MarketSummaryCard
      {...props}
      onPress={onPress}
      accessibilityLabel="Mini 500, 5,842.47, down 0.55%"
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Mini 500, 5,842.47, down 0.55%' }));
  expect(onPress).toHaveBeenCalledOnce();
});

it('shows a flat change without an arrow', () => {
  render(
    <MarketSummaryCard
      {...props}
      direction="flat"
      changeText="0.00 (0.00%)"
      changeLabel="Unchanged today"
    />,
  );
  expect(
    screen.getAllByText((_, node) => node?.textContent === '0.00 (0.00%)').length,
  ).toBeGreaterThan(0);
  expect(screen.queryByText(/[▲▼]/)).toBeNull();
});

it('cannot be pressed while it loads', () => {
  render(<MarketSummaryCard {...props} loading onPress={vi.fn()} accessibilityLabel="Mini 500" />);
  expect(screen.queryByRole('button')).toBeNull();
});
