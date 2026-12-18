import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PriceChart, type PriceChartProps } from '.';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const points = [
  { time: 0, price: 10 },
  { time: 10, price: 20 },
  { time: 100, price: 15 },
];
const props: PriceChartProps = {
  points,
  accessibilityLabel: '1 day: up',
  formatPrice: (price) => `$${price}`,
  formatTime: (time) => `t${time}`,
  onRetry: () => {},
  texts: { loading: 'Loading', errorTitle: 'Failed', retry: 'Retry', emptyTitle: 'Nothing' },
  testID: 'chart',
};
const slider = () => screen.getByRole('slider', { name: '1 day: up' });
// Without the invisible characters around the time.
const value = () =>
  slider()
    .getAttribute('aria-valuetext')
    ?.replace(/[\u2068\u2069]/g, '');
const tooltip = () => screen.queryByTestId('chart-canvas-tooltip');

describe('PriceChart', () => {
  it('goes from point to point with the keys, starting at the latest', async () => {
    render(<PriceChart {...props} />);
    expect(value()).toBe('$15, t100');
    expect(tooltip()).toBeNull();
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    expect(value()).toBe('$20, t10');
    expect(tooltip()?.textContent).toContain('$20');
    await userEvent.keyboard('{Home}{ArrowLeft}');
    expect(value()).toBe('$10, t0');
    await userEvent.keyboard('{End}');
    expect(value()).toBe('$15, t100');
    await userEvent.keyboard('{Escape}');
    expect(tooltip()).toBeNull();
  });

  it('follows the pointer to the nearest time', () => {
    render(<PriceChart {...props} />);
    vi.spyOn(slider(), 'getBoundingClientRect').mockReturnValue(new DOMRect(50, 0, 200, 100));
    fireEvent.pointerMove(slider(), { clientX: 50 + 0.2 * 200 });
    expect(value()).toBe('$20, t10');
    fireEvent.pointerLeave(slider());
    expect(tooltip()).toBeNull();
  });

  it('keeps the crosshair when a click gives it the focus', async () => {
    render(<PriceChart {...props} />);
    vi.spyOn(slider(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100));
    await userEvent.pointer({ target: slider(), coords: { clientX: 20 }, keys: '[MouseLeft]' });
    expect(document.activeElement).toBe(slider());
    expect(tooltip()?.textContent).toContain('$20');
  });

  it('stays on the chosen time when new prices come in, and lets go when it is gone', async () => {
    const { rerender } = render(<PriceChart {...props} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    rerender(<PriceChart {...props} points={[...points.slice(1), { time: 110, price: 30 }]} />);
    expect(value()).toBe('$20, t10');
    rerender(<PriceChart {...props} points={[{ time: 110, price: 30 }]} />);
    expect(tooltip()).toBeNull();
    expect(value()).toBe('$30, t110');
  });

  it('stays on the latest point when each price replaces it', async () => {
    const live = (time: number, price: number) => (
      <PriceChart {...props} points={[...points.slice(0, 2), { time, price }]} live />
    );
    const { rerender } = render(live(100, 15));
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    rerender(live(101, 16));
    expect(tooltip()?.textContent).toContain('$16');
  });

  it('does not change what screen readers get with the live price, only when they come', () => {
    const live = (time: number, price: number) => (
      <PriceChart {...props} points={[...points, { time, price }]} live />
    );
    const { rerender } = render(live(110, 16));
    rerender(live(120, 17));
    expect(value()).toBe('$16, t110');
    fireEvent.focus(slider());
    expect(value()).toBe('$17, t120');
    rerender(<PriceChart {...props} points={[{ time: 5, price: 1 }, ...points]} />);
    rerender(<PriceChart {...props} points={points.slice(1)} />);
    expect(value()).toBe('$15, t100');
  });

  it('keeps one live region, so that a change is heard', () => {
    const { rerender } = render(<PriceChart {...props} />);
    const region = screen.getByRole('status');
    expect(region.textContent).toBe('');
    rerender(<PriceChart {...props} state="loading" />);
    expect(screen.getByRole('status')).toBe(region);
    expect(region.textContent).toBe('Loading');
  });

  it('stays left to right', () => {
    render(<PriceChart {...props} formatAxis={(time) => `a${time}`} />);
    expect(screen.getByTestId('chart-canvas').dir).toBe('ltr');
    expect(screen.getByTestId('chart-canvas').textContent?.replace(/[\u2068\u2069]/g, '')).toBe(
      'a0a25a50a75a100',
    );
  });

  it('says that it loads, failed or has nothing, and can try again', async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<PriceChart {...props} state="loading" />);
    expect(screen.getByRole('status').textContent).toBe('Loading');
    rerender(<PriceChart {...props} state="error" onRetry={onRetry} />);
    expect(screen.getByRole('status').textContent).toContain('Failed');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
    // The button goes away. The focus must not.
    expect(document.activeElement).toBe(screen.getByRole('status'));
    rerender(<PriceChart {...props} points={[]} />);
    expect(screen.getByRole('status').textContent).toBe('Nothing');
    expect(screen.queryByRole('slider')).toBeNull();
  });
});
