import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ToastProvider, useToast, type ToastOptions } from '.';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

let show: (toast: ToastOptions) => void;
function Page() {
  show = useToast();
  return null;
}
const setup = () =>
  render(
    <ToastProvider closeLabel="Close">
      <Page />
    </ToastProvider>,
  );
const wait = (time: number) => act(() => vi.advanceTimersByTime(time));

it('gives the focus back when it goes away, by a press or by its timer', () => {
  render(
    <ToastProvider closeLabel="Close">
      <Page />
      <button>Save</button>
    </ToastProvider>,
  );
  const save = screen.getByRole('button', { name: 'Save' });
  const leaves = [
    () => void fireEvent.click(screen.getByRole('button', { name: 'Close' })),
    () => void vi.advanceTimersByTime(5000),
  ];
  for (const leave of leaves) {
    save.focus();
    act(() => show({ message: 'Saved' }));
    act(() => screen.getByRole('button', { name: 'Close' }).focus());
    act(leave);
    expect(document.activeElement).toBe(save);
  }
});

it('is read aloud and goes away by itself', () => {
  setup();
  const region = screen.getByRole('status');
  expect(region.textContent).toBe('');
  act(() => show({ message: 'Saved' }));
  expect(region.textContent).toBe('Saved');
  wait(4999);
  expect(region.textContent).toBe('Saved');
  wait(1);
  expect(region.textContent).toBe('');
});

it('starts its time again for a new message', () => {
  setup();
  act(() => show({ message: 'One' }));
  wait(4000);
  act(() => show({ message: 'Two' }));
  wait(4000);
  expect(screen.getByRole('status').textContent).toBe('Two');
});

it('waits for the person when there is an action or an error', () => {
  setup();
  const onPress = vi.fn();
  act(() => show({ message: 'Not saved', action: { label: 'Retry', onPress } }));
  wait(60_000);
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(onPress).toHaveBeenCalledOnce();
  expect(screen.getByRole('status').textContent).toBe('');

  act(() => show({ message: 'Failed', tone: 'error' }));
  wait(60_000);
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.getByRole('status').textContent).toBe('');
});

it('leaves no timer behind when it goes away with the page', () => {
  const { unmount } = setup();
  act(() => show({ message: 'Saved' }));
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it('can show another message from its action', () => {
  setup();
  const onPress = () => show({ message: 'Saved now' });
  act(() => show({ message: 'Not saved', action: { label: 'Retry', onPress } }));
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(screen.getByRole('status').textContent).toBe('Saved now');
});
