import { lightTheme } from '@sarwa/tokens';
import { act, render, screen } from '@testing-library/react-native';
import { FLASH_DURATION } from '../../internal/useFlash';
import { PriceText } from '.';

beforeEach(() => void jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const price = (value: number | undefined, stale = false) => (
  <PriceText text={`$${value}`} value={value} stale={stale} testID="price" />
);
const background = () => screen.getByTestId('price').parent;
const wait = (time: number) => act(() => jest.advanceTimersByTime(time));

it('flashes for a short time when the price changes', async () => {
  const { rerender } = await render(<PriceText text="$10" value={10} testID="price" />);
  await rerender(<PriceText text="$11" value={11} testID="price" />);
  expect(background()).toHaveStyle({ backgroundColor: lightTheme.color.priceFlashUp });
  await wait(FLASH_DURATION);
  expect(background()).toHaveStyle({ backgroundColor: 'transparent' });
});

it('flashes down when the price falls', async () => {
  const { rerender } = await render(price(10));
  await rerender(price(9));
  expect(background()).toHaveStyle({ backgroundColor: lightTheme.color.priceFlashDown });
});

it('flashes each price of the API, every 500 ms', async () => {
  const { rerender } = await render(price(10));
  for (const value of [11, 12, 13]) {
    await rerender(price(value));
    expect(background()).toHaveStyle({ backgroundColor: lightTheme.color.priceFlashUp });
    await wait(400);
    expect(background()).toHaveStyle({ backgroundColor: 'transparent' });
    await wait(100);
  }
});

it('does not flash for the first price, the same price, or an old one', async () => {
  const { rerender } = await render(price(undefined));
  await rerender(price(10));
  expect(background()).toHaveStyle({ backgroundColor: 'transparent' });
  await rerender(price(10));
  expect(background()).toHaveStyle({ backgroundColor: 'transparent' });
  await rerender(price(11, true));
  expect(background()).toHaveStyle({ backgroundColor: 'transparent' });
  expect(screen.getByTestId('price')).toHaveStyle({ color: lightTheme.color.textMuted });
});

it('does not flash when the price before or after is not a number', async () => {
  const { rerender } = await render(price(10));
  await rerender(price(NaN));
  expect(background()).toHaveStyle({ backgroundColor: 'transparent' });
  await wait(FLASH_DURATION);
  await rerender(price(11));
  expect(background()).toHaveStyle({ backgroundColor: 'transparent' });
});

it('leaves no timer behind', async () => {
  // React Native keeps timers of its own, so this looks at the one of the flash only.
  const start = jest.spyOn(globalThis, 'setTimeout');
  const stop = jest.spyOn(globalThis, 'clearTimeout');
  const { rerender, unmount } = await render(price(10));
  await rerender(price(11));
  const flashes = start.mock.results.filter((_, i) => start.mock.calls[i]![1] === FLASH_DURATION);
  expect(flashes).toHaveLength(1);
  await unmount();
  expect(stop.mock.calls.map(([timer]) => timer)).toContain(flashes[0]!.value);
});
