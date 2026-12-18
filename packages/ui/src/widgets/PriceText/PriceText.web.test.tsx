import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FLASH_DURATION } from '../../internal/useFlash';
import { PriceText } from '.';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const price = (value: number | undefined, stale = false) => (
  <PriceText text={`$${value}`} value={value} stale={stale} testID="price" />
);
const flash = () =>
  /price-flash-(up|down)/.exec(screen.getByTestId('price').parentElement!.className)?.[1];
const wait = (time: number) => act(() => vi.advanceTimersByTime(time));

it('flashes in the direction of a change, for a short time', () => {
  const { rerender } = render(price(10));
  expect(flash()).toBeUndefined();
  rerender(price(11));
  expect(flash()).toBe('up');
  wait(FLASH_DURATION - 1);
  expect(flash()).toBe('up');
  wait(1);
  expect(flash()).toBeUndefined();
  rerender(price(10));
  expect(flash()).toBe('down');
});

it('starts again when the price moves during a flash', () => {
  const { rerender } = render(price(10));
  rerender(price(11));
  wait(FLASH_DURATION - 10);
  rerender(price(12));
  wait(FLASH_DURATION - 10);
  expect(flash()).toBe('up');
});

it('is over before the next price of the API, so that each one flashes', () => {
  const { rerender } = render(price(10));
  for (const value of [11, 12, 13]) {
    rerender(price(value));
    expect(flash()).toBe('up');
    wait(400);
    expect(flash()).toBeUndefined();
    wait(100);
  }
});

it('does not flash for the first price, the same price, or an old one', () => {
  const { rerender } = render(price(undefined));
  rerender(price(10));
  expect(flash()).toBeUndefined();
  rerender(price(10));
  expect(flash()).toBeUndefined();
  rerender(price(11, true));
  expect(flash()).toBeUndefined();
});

it('takes a price that is not a number', () => {
  const { rerender } = render(price(NaN));
  rerender(price(NaN));
  expect(screen.getByTestId('price')).toBeTruthy();
});

it('does not flash when the price before or after is not a number', () => {
  const { rerender } = render(price(10));
  rerender(price(NaN));
  expect(flash()).toBeUndefined();
  wait(FLASH_DURATION);
  rerender(price(11));
  expect(flash()).toBeUndefined();
});

it('leaves no timer behind', () => {
  const { rerender, unmount } = render(price(10));
  rerender(price(11));
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
