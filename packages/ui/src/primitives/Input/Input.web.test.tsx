import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { Input, type InputProps } from '.';

afterEach(cleanup);

function Field(props: Partial<InputProps>) {
  const [value, setValue] = useState(props.value ?? '');
  return <Input label="Headline" {...props} value={value} onChange={setValue} />;
}

it('has its label as name and reports what is typed', async () => {
  const onSubmit = vi.fn();
  render(<Field onSubmit={onSubmit} />);
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Headline' });
  await userEvent.type(input, 'Hello{Enter}');
  expect(input.value).toBe('Hello');
  expect(onSubmit).toHaveBeenCalledOnce();
});

it('describes the field with the hint, or with the error instead', () => {
  const describedBy = () =>
    document.getElementById(screen.getByRole('textbox').getAttribute('aria-describedby')!)
      ?.textContent;
  const { rerender } = render(<Field hint="Up to 60" />);
  expect(describedBy()).toBe('Up to 60');
  expect(screen.getByRole('textbox').hasAttribute('aria-invalid')).toBe(false);
  rerender(<Field hint="Up to 60" error="Too short" />);
  expect(describedBy()).toBe('Too short');
  expect(screen.getByRole('textbox').getAttribute('aria-invalid')).toBe('true');
});

it('can be cleared while there is text, and keeps the focus', async () => {
  render(<Field type="search" clearLabel="Clear" value="AAPL" />);
  await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
  const input = screen.getByRole<HTMLInputElement>('searchbox');
  expect(input.value).toBe('');
  expect(document.activeElement).toBe(input);
  expect(screen.queryByRole('button')).toBeNull();
});

it('keeps numbers as they were typed, left to right', async () => {
  render(<Field type="number" />);
  const input = screen.getByRole<HTMLInputElement>('textbox');
  await userEvent.type(input, '1.50');
  expect(input.value).toBe('1.50');
  expect(input.dir).toBe('ltr');
  expect(input.inputMode).toBe('decimal');
});

it('hides a password and lets the password manager fill it', async () => {
  render(<Field type="password" label="Password" />);
  const input = screen.getByLabelText<HTMLInputElement>('Password');
  await userEvent.type(input, 'secret');
  expect(input.value).toBe('secret');
  expect(input.type).toBe('password');
  expect(input.autocomplete).toBe('current-password');
  expect(input.dir).toBe('ltr');
});
