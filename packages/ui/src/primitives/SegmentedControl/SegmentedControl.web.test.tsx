import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { SegmentedControl } from '.';

afterEach(cleanup);

const options = [
  { value: '1d', label: '1D', accessibilityLabel: '1 day' },
  { value: '1w', label: '1W', accessibilityLabel: '1 week' },
] as const;

it('is a group of radio buttons that says what is chosen', async () => {
  const onChange = vi.fn();
  function Control() {
    const [value, setValue] = useState<'1d' | '1w'>('1d');
    return (
      <SegmentedControl
        accessibilityLabel="Period"
        options={options}
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  }
  render(<Control />);
  expect(screen.getByRole('radiogroup', { name: 'Period' })).toBeTruthy();
  expect(screen.getByRole('radio', { name: '1 day', checked: true })).toBeTruthy();
  await userEvent.click(screen.getByText('1W'));
  expect(screen.getByRole('radio', { name: '1 week', checked: true })).toBeTruthy();
  await userEvent.keyboard('{ArrowLeft}');
  expect(onChange.mock.calls).toEqual([['1w'], ['1d']]);
});

it('keeps the focus on the chosen option when it becomes disabled', async () => {
  const control = (disabled: boolean) => (
    <SegmentedControl
      accessibilityLabel="Period"
      options={options}
      value="1w"
      onChange={() => {}}
      disabled={disabled}
    />
  );
  const { rerender } = render(control(false));
  await userEvent.tab();
  const chosen = screen.getByRole('radio', { name: '1 week' });
  expect(document.activeElement).toBe(chosen);
  rerender(control(true));
  expect(document.activeElement).toBe(chosen);
});

it('does nothing while disabled', async () => {
  const onChange = vi.fn();
  render(
    <SegmentedControl
      accessibilityLabel="Period"
      options={options}
      value="1d"
      onChange={onChange}
      disabled
    />,
  );
  await userEvent.click(screen.getByText('1W'));
  expect(onChange).not.toHaveBeenCalled();
});

it('draws tabs as words with no box, and they are still radio buttons', () => {
  render(
    <SegmentedControl
      accessibilityLabel="Top movers"
      options={options}
      value="1d"
      onChange={() => {}}
      variant="tabs"
      testID="tabs"
    />,
  );
  expect(screen.getByTestId('tabs').className).not.toContain('ui:border');
  expect(screen.getByRole('radio', { name: '1 day' })).toHaveProperty('checked', true);
});
