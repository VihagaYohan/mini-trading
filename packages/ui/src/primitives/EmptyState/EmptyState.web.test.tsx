import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { EmptyState, ErrorState } from '.';

afterEach(cleanup);

it('says what is missing and what to do, without interrupting', async () => {
  const onPress = vi.fn();
  render(
    <EmptyState
      icon="star"
      title="Your watchlist is empty"
      body="Save a stock"
      heading={3}
      action={{ label: 'Open Market', onPress, href: '#market' }}
    />,
  );
  expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Your watchlist is empty');
  expect(screen.queryByRole('alert')).toBeNull();
  await userEvent.click(screen.getByRole('link', { name: 'Open Market' }));
  expect(onPress).toHaveBeenCalledOnce();
});

it('reads errors aloud, without the buttons', () => {
  render(
    <ErrorState
      title="Not loaded"
      body="Try again."
      action={{ label: 'Retry', onPress: vi.fn(), loading: true }}
    />,
  );
  expect(screen.getByRole('alert').textContent).toBe('Not loadedTry again.');
  expect(screen.getByRole('button', { name: 'Retry' }).getAttribute('aria-busy')).toBe('true');
});

it('stays quiet when the page already says what failed', () => {
  render(<ErrorState title="Prices could not be loaded" announce={false} />);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Prices could not be loaded' })).toBeTruthy();
});
