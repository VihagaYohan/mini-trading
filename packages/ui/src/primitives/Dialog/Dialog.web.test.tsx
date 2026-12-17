import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../theme';
import { Button } from '../Button';
import { Dialog } from '.';

afterEach(cleanup);

const props = { closeLabel: 'Close', title: 'Discard draft?', testID: 'dialog' };

it('is a modal dialog, named after its title, and only there while open', () => {
  const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
  const { rerender } = render(<Dialog {...props} open={false} onClose={vi.fn()} />);
  expect(screen.queryByRole('dialog')).toBeNull();
  rerender(<Dialog {...props} open onClose={vi.fn()} />);
  expect(screen.getByRole('dialog', { name: 'Discard draft?' })).toBeTruthy();
  expect(showModal).toHaveBeenCalledOnce();
});

it('asks to be closed with the button, Escape and a press outside', async () => {
  const onClose = vi.fn();
  render(
    <Dialog {...props} open onClose={onClose}>
      Text
    </Dialog>,
  );
  const dialog = screen.getByTestId('dialog');
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalledTimes(1);

  // The browser sends this for Escape. The page decides, so it must not close by itself.
  const cancel = new Event('cancel', { cancelable: true });
  fireEvent(dialog, cancel);
  expect(cancel.defaultPrevented).toBe(true);
  expect(onClose).toHaveBeenCalledTimes(2);

  await userEvent.click(dialog);
  expect(onClose).toHaveBeenCalledTimes(3);

  await userEvent.click(screen.getByText('Text'));
  // Selecting text that ends outside.
  fireEvent.pointerDown(screen.getByText('Text'));
  fireEvent.click(dialog);
  expect(onClose).toHaveBeenCalledTimes(3);
});

it('closes the native dialog when it goes away, and lets the page scroll again', () => {
  const onClose = vi.fn();
  const close = vi.spyOn(HTMLDialogElement.prototype, 'close');
  const { rerender } = render(<Dialog {...props} open onClose={onClose} />);
  expect(document.documentElement.style.overflow).toBe('hidden');
  rerender(<Dialog {...props} open={false} onClose={onClose} />);
  expect(close).toHaveBeenCalled();
  expect(document.documentElement.style.overflow).toBe('');
  expect(onClose).not.toHaveBeenCalled();
});

it('comes back when the browser closes it and the app does not', async () => {
  const onClose = vi.fn();
  render(<Dialog {...props} open onClose={onClose} />);
  const dialog = screen.getByRole<HTMLDialogElement>('dialog');
  dialog.close();
  expect(onClose).toHaveBeenCalledOnce();
  await vi.waitFor(() => expect(dialog.open).toBe(true));
});

it('stays open in strict mode, which mounts everything twice', async () => {
  function Page() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button label="Open" onPress={() => setOpen(true)} />
        <Dialog {...props} open={open} onClose={() => setOpen(false)} />
      </>
    );
  }
  render(<Page />, { wrapper: StrictMode });
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  expect(screen.getByRole<HTMLDialogElement>('dialog').open).toBe(true);
});

it('keeps the theme and direction of where it is, such as a preview', () => {
  render(
    <ThemeProvider theme="light" language="en">
      <ThemeProvider theme="dark" language="ar">
        <Dialog {...props} open onClose={vi.fn()} />
      </ThemeProvider>
    </ThemeProvider>,
  );
  const provider = screen.getByRole('dialog').closest('[data-theme]');
  expect(provider?.getAttribute('data-theme')).toBe('dark');
  expect(provider?.getAttribute('dir')).toBe('rtl');
});
