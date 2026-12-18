import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeSwitcher } from '.';

afterEach(cleanup);

const labels = { light: 'Light', dark: 'Dark', system: 'System' };

it('offers light, dark and system in that order, and reports the choice', async () => {
  const onChange = vi.fn();
  render(
    <ThemeSwitcher accessibilityLabel="Theme" labels={labels} value="system" onChange={onChange} />,
  );
  const group = screen.getByRole('radiogroup', { name: 'Theme' });
  const radios = screen.getAllByRole<HTMLInputElement>('radio');
  expect(group.contains(radios[0]!)).toBe(true);
  expect(radios.map((radio) => radio.getAttribute('aria-label'))).toEqual([
    'Light',
    'Dark',
    'System',
  ]);
  expect(radios.map((radio) => radio.checked)).toEqual([false, false, true]);
  await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
  expect(onChange).toHaveBeenCalledWith('dark');
});
