import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { PriceChart, type PriceChartProps } from '.';

const props: PriceChartProps = {
  points: [
    { time: 0, price: 10 },
    { time: 10, price: 20 },
    { time: 100, price: 15 },
  ],
  accessibilityLabel: '1 day: up',
  formatPrice: (price) => `$${price}`,
  formatTime: (time) => `t${time}`,
  onRetry: () => {},
  texts: { loading: 'Loading', errorTitle: 'Failed', retry: 'Retry', emptyTitle: 'Nothing' },
  testID: 'chart',
};
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const canvas = () => screen.getByTestId('chart-canvas-plot');
const value = () => canvas().props.accessibilityValue.text.replace(/[\u2068\u2069]/g, '');

it('can be read point by point, like a slider', async () => {
  await render(<PriceChart {...props} />);
  expect(canvas().props.accessibilityRole).toBe('adjustable');
  expect(value()).toBe('$15, t100');
  const step = (actionName: string) =>
    fireEvent(canvas(), 'accessibilityAction', { nativeEvent: { actionName } });
  await step('decrement');
  expect(value()).toBe('$20, t10');
  await step('increment');
  expect(value()).toBe('$15, t100');
});

it('goes back to the latest point some time after the last step', async () => {
  jest.useFakeTimers();
  await render(<PriceChart {...props} />);
  await fireEvent(canvas(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(value()).toBe('$20, t10');
  await act(() => jest.advanceTimersByTime(10_000));
  expect(value()).toBe('$15, t100');
  jest.useRealTimers();
});

it('renews what screen readers get now and then, not at every price', async () => {
  jest.useFakeTimers();
  const { rerender } = await render(<PriceChart {...props} live />);
  await rerender(
    <PriceChart {...props} points={[...props.points, { time: 110, price: 16 }]} live />,
  );
  expect(value()).toBe('$15, t100');
  await act(() => jest.advanceTimersByTime(15_000));
  expect(value()).toBe('$16, t110');
  jest.useRealTimers();
});

it('follows a finger and lets go', async () => {
  await render(<PriceChart {...props} live />);
  await fireEvent(canvas(), 'layout', { nativeEvent: { layout: { width: 200 } } });
  await fireEvent(canvas(), 'responderGrant', { nativeEvent: { locationX: 40 } });
  expect(value()).toBe('$20, t10');
  expect(screen.getByTestId('chart-canvas-tooltip')).toBeOnTheScreen();
  await fireEvent(canvas(), 'responderMove', { nativeEvent: { locationX: 1 } });
  expect(value()).toBe('$10, t0');
  await fireEvent(canvas(), 'responderRelease', { nativeEvent: {} });
  expect(screen.queryByTestId('chart-canvas-tooltip')).toBeNull();
});

it('stays left to right', async () => {
  await render(<PriceChart {...props} />);
  expect(screen.getByTestId('chart-canvas')).toHaveStyle({ direction: 'ltr' });
});

it('tells screen readers that it loads, failed or has nothing, but not when it is drawn', async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => {});
  const { rerender } = await render(<PriceChart {...props} state="loading" />);
  // The tests run as iOS.
  expect(announce).toHaveBeenLastCalledWith('Loading', { queue: true });
  expect(screen.queryByTestId('chart-canvas')).toBeNull();
  const heard = announce.mock.calls.length;
  await rerender(<PriceChart {...props} />);
  expect(screen.getByTestId('chart-canvas')).toBeOnTheScreen();
  expect(announce).toHaveBeenCalledTimes(heard);
  await rerender(<PriceChart {...props} state="error" />);
  expect(announce).toHaveBeenLastCalledWith('Failed', { queue: true });
  await rerender(<PriceChart {...props} points={[]} />);
  expect(announce).toHaveBeenLastCalledWith('Nothing', { queue: true });
  expect(screen.getByText('Nothing')).toBeOnTheScreen();
  expect(screen.queryByTestId('chart-canvas')).toBeNull();
  expect(announce).toHaveBeenCalledTimes(heard + 2);
});

it('leaves no timer behind', async () => {
  jest.useFakeTimers();
  // React Native keeps timers of its own, so this looks at the ones of the chart only.
  const timeouts = jest.spyOn(globalThis, 'setTimeout');
  const intervals = jest.spyOn(globalThis, 'setInterval');
  const clearedTimeouts = jest.spyOn(globalThis, 'clearTimeout');
  const clearedIntervals = jest.spyOn(globalThis, 'clearInterval');
  const { unmount } = await render(<PriceChart {...props} live />);
  await fireEvent(canvas(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  const started = (spy: jest.SpyInstance, delay: number) =>
    spy.mock.results.filter((_, i) => spy.mock.calls[i]![1] === delay).map((r) => r.value);
  const step = started(timeouts, 10_000);
  const renew = started(intervals, 15_000);
  expect(step).toHaveLength(1);
  expect(renew).toHaveLength(1);
  await unmount();
  expect(clearedTimeouts.mock.calls.map(([timer]) => timer)).toContain(step[0]);
  expect(clearedIntervals.mock.calls.map(([timer]) => timer)).toContain(renew[0]);
  jest.useRealTimers();
});

it('can try again after an error', async () => {
  const onRetry = jest.fn();
  await render(<PriceChart {...props} state="error" onRetry={onRetry} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
