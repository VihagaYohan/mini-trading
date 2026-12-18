import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { ToastProvider, useToast, type ToastOptions } from '.';

let show: (toast: ToastOptions) => void;
function Page() {
  show = useToast();
  return null;
}

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const setup = () =>
  render(
    <ToastProvider closeLabel="Close">
      <Page />
    </ToastProvider>,
  );
const wait = (time: number) => act(() => jest.advanceTimersByTime(time));

it('goes away by itself after five seconds', async () => {
  jest.useFakeTimers();
  await setup();
  await act(() => show({ message: 'Saved' }));
  await wait(4999);
  expect(screen.getByText('Saved')).toBeOnTheScreen();
  await wait(1);
  expect(screen.queryByText('Saved')).toBeNull();
});

it('starts its time again and is read again when the same message comes back', async () => {
  jest.useFakeTimers();
  const announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => {});
  await setup();
  await act(() => show({ message: 'Saved' }));
  const heard = announce.mock.calls.length;
  await wait(4000);
  await act(() => show({ message: 'Saved' }));
  await wait(4000);
  expect(screen.getByText('Saved')).toBeOnTheScreen();
  expect(announce).toHaveBeenCalledTimes(heard + 1);
  expect(announce).toHaveBeenLastCalledWith('Saved', { queue: true });
  await wait(1000);
  expect(screen.queryByText('Saved')).toBeNull();
});

it('waits for the person when it is an error, until they close it', async () => {
  jest.useFakeTimers();
  await setup();
  await act(() => show({ message: 'Failed', tone: 'error' }));
  await wait(60_000);
  expect(screen.getByText('Failed')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByText('Failed')).toBeNull();
});

it('shows one message at a time, the newest', async () => {
  await setup();
  await act(() => show({ message: 'One' }));
  await act(() => show({ message: 'Two' }));
  expect(screen.queryByText('One')).toBeNull();
  expect(screen.getByText('Two')).toBeOnTheScreen();
});

it('leaves no timer behind when it goes away with the screen', async () => {
  jest.useFakeTimers();
  // React Native keeps timers of its own, so this looks at the five seconds of the toast only.
  const start = jest.spyOn(globalThis, 'setTimeout');
  const stop = jest.spyOn(globalThis, 'clearTimeout');
  const { unmount } = await setup();
  await act(() => show({ message: 'Saved' }));
  const timers = start.mock.results.filter((_, i) => start.mock.calls[i]![1] === 5000);
  expect(timers).toHaveLength(1);
  await unmount();
  expect(stop.mock.calls.map(([timer]) => timer)).toContain(timers[0]!.value);
});

it('shows a message with an action and tells screen readers', async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => {});
  const onPress = jest.fn();
  await render(
    <ToastProvider closeLabel="Close">
      <Page />
    </ToastProvider>,
  );
  await act(() => show({ message: 'Not saved', action: { label: 'Retry', onPress } }));
  expect(screen.getByText('Not saved')).toBeOnTheScreen();
  // The tests run as iOS.
  expect(announce).toHaveBeenCalledWith('Not saved', { queue: true });
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('Not saved')).toBeNull();
});
