import { act, fireEvent, render, screen } from '@testing-library/react-native';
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

it('can try again after an error', async () => {
  const onRetry = jest.fn();
  await render(<PriceChart {...props} state="error" onRetry={onRetry} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
