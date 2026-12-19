import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Sparkline } from '.';

afterEach(cleanup);

it('draws a line in the colour of the change, only with two prices or more', () => {
  const { rerender } = render(<Sparkline prices={[1, 2]} direction="down" testID="line" />);
  const line = screen.getByTestId('line');
  expect(line.getAttribute('aria-hidden')).toBe('true');
  expect(line.classList).toContain('ui:text-price-down');
  expect(line.querySelector('path')).not.toBeNull();
  rerender(<Sparkline prices={[1]} direction="down" testID="line" />);
  expect(line.querySelector('path')).toBeNull();
});

it('takes the text colour of a brand surface, and a larger size for cards', () => {
  render(<Sparkline prices={[1, 2]} direction="up" size="lg" onBrandSurface testID="line" />);
  const line = screen.getByTestId('line');
  expect(line.classList).toContain('ui:text-brand-on-surface');
  expect(line.getAttribute('width')).toBe('120');
});
