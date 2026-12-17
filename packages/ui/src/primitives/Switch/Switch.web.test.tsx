import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { Switch } from '.';

afterEach(cleanup);

it('says its state and asks for the other one', async () => {
  const onChange = vi.fn();
  const { rerender } = render(<Switch value accessibilityLabel="Alerts" onChange={onChange} />);
  await userEvent.click(screen.getByRole('switch', { name: 'Alerts', checked: true }));
  expect(onChange).toHaveBeenLastCalledWith(false);
  rerender(<Switch value={false} accessibilityLabel="Alerts" onChange={onChange} />);
  await userEvent.click(screen.getByRole('switch', { checked: false }));
  expect(onChange).toHaveBeenLastCalledWith(true);
});

it('does nothing while disabled', async () => {
  const onChange = vi.fn();
  render(<Switch value accessibilityLabel="Alerts" onChange={onChange} disabled />);
  await userEvent.click(screen.getByRole('switch'));
  expect(onChange).not.toHaveBeenCalled();
});
