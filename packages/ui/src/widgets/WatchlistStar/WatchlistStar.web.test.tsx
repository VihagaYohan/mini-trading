import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { WatchlistStar } from '.';

afterEach(cleanup);

it('is a toggle that keeps its name', async () => {
  const onToggle = vi.fn();
  const star = (saved: boolean) => (
    <WatchlistStar saved={saved} onToggle={onToggle} accessibilityLabel="AAPL in watchlist" />
  );
  const { rerender } = render(star(false));
  await userEvent.click(screen.getByRole('button', { name: 'AAPL in watchlist', pressed: false }));
  expect(onToggle).toHaveBeenCalledOnce();
  rerender(star(true));
  expect(screen.getByRole('button', { name: 'AAPL in watchlist', pressed: true })).toBeTruthy();
});
