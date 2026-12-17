import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { IconButton } from '.';

afterEach(cleanup);

it('has a name and calls onPress', async () => {
  const onPress = vi.fn();
  render(<IconButton icon="search" accessibilityLabel="Search" onPress={onPress} />);
  const button = screen.getByRole('button', { name: 'Search' });
  expect(button.hasAttribute('aria-pressed')).toBe(false);
  await userEvent.click(button);
  expect(onPress).toHaveBeenCalledOnce();
});

it('says whether a toggle is on', () => {
  const { rerender } = render(<IconButton icon="star" accessibilityLabel="Saved" pressed />);
  expect(screen.getByRole('button', { name: 'Saved', pressed: true })).toBeTruthy();
  rerender(<IconButton icon="star" accessibilityLabel="Saved" pressed={false} />);
  expect(screen.getByRole('button', { name: 'Saved', pressed: false })).toBeTruthy();
});
