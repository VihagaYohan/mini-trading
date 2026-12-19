import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { Text } from '../Text';
import { Card } from '.';

afterEach(cleanup);

it('only groups its content by default', () => {
  render(<Card>Summary</Card>);
  expect(screen.queryByRole('button')).toBeNull();
});

it('can be pressed as a whole and keeps its headings', async () => {
  const onPress = vi.fn();
  render(
    <Card onPress={onPress} accessibilityLabel="Open Apple">
      <Text heading={2}>Apple</Text>
    </Card>,
  );
  expect(screen.getByRole('heading', { name: 'Apple' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Open Apple' }));
  expect(onPress).toHaveBeenCalledOnce();
});

it('is a link when it has an address', () => {
  render(<Card onPress={vi.fn()} href="#aapl" accessibilityLabel="Open Apple" />);
  expect(screen.getByRole('link', { name: 'Open Apple' }).getAttribute('href')).toBe('#aapl');
});

it('fills itself with the brand colour', () => {
  render(<Card variant="brand" testID="card" />);
  expect(screen.getByTestId('card').classList).toContain('ui:bg-brand-surface');
});

it('dims a pressable brand card, where an outline would not show', () => {
  render(<Card variant="brand" onPress={() => {}} accessibilityLabel="Open" testID="card" />);
  const { classList } = screen.getByTestId('card');
  expect(classList).toContain('ui:hover:opacity-90');
  expect(classList).not.toContain('ui:hover:border-border-strong');
});
