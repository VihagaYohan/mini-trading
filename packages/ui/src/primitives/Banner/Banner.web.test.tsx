import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { Banner } from '.';

afterEach(cleanup);

it('interrupts screen readers only for danger', () => {
  const { rerender } = render(<Banner message="Market closed" />);
  expect(screen.getByRole('status').textContent).toBe('Market closed');
  rerender(<Banner tone="danger" message="Not loaded" />);
  expect(screen.getByRole('alert').textContent).toBe('Not loaded');
});

it('has an action and can be hidden', async () => {
  const onPress = vi.fn();
  const onDismiss = vi.fn();
  render(
    <Banner
      message="Offline"
      action={{ label: 'Retry', onPress }}
      onDismiss={onDismiss}
      dismissLabel="Hide"
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(onPress).toHaveBeenCalledOnce();
  await userEvent.click(screen.getByRole('button', { name: 'Hide' }));
  expect(onDismiss).toHaveBeenCalledOnce();
});
