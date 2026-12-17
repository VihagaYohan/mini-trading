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
const tooltip = () => screen.queryByTestId('chart-tooltip');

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

  it('stays left to right', () => {
    render(<PriceChart {...props} formatAxis={(time) => `a${time}`} />);
    expect(screen.getByTestId('chart').dir).toBe('ltr');
    expect(screen.getByTestId('chart').textContent?.replace(/[\u2068\u2069]/g, '')).toBe(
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
    rerender(<PriceChart {...props} points={[]} />);
    expect(screen.getByRole('status').textContent).toBe('Nothing');
    expect(screen.queryByRole('slider')).toBeNull();
  });
});
