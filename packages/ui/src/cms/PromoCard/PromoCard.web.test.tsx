import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { PromoCard } from '.';

afterEach(cleanup);

it('is one control named by its title and call to action when the whole card leads somewhere', async () => {
  const onPress = vi.fn();
  render(
    <PromoCard
      title="Keep your watchlist in sync"
      ctaLabel="Sign in"
      tone="brand"
      onPress={onPress}
    />,
  );
  const card = screen.getByRole('button', { name: 'Keep your watchlist in sync, Sign in' });
  await userEvent.click(card);
  expect(onPress).toHaveBeenCalledOnce();
  expect(screen.getAllByRole('button')).toHaveLength(1);
});

it('has its own button otherwise', async () => {
  const onPress = vi.fn();
  render(<PromoCard title="Prices are simulated" action={{ label: 'Learn more', onPress }} />);
  await userEvent.click(screen.getByRole('button', { name: 'Learn more' }));
  expect(onPress).toHaveBeenCalledOnce();
  expect(screen.getByRole('heading', { name: 'Prices are simulated' })).toBeTruthy();
});

it('turns the action of a brand card into its call to action, and reads the body with it', async () => {
  const onPress = vi.fn();
  render(
    <PromoCard
      title="Keep your watchlist in sync"
      body="On every device"
      tone="brand"
      action={{ label: 'Sign in', onPress }}
    />,
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Keep your watchlist in sync, On every device, Sign in' }),
  );
  expect(onPress).toHaveBeenCalledOnce();
  expect(screen.getAllByRole('button')).toHaveLength(1);
});
