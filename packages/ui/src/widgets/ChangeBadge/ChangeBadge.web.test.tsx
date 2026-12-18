import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChangeBadge } from '.';

afterEach(cleanup);

it.each([
  ['up', '▲\u00a0+1.20%', 'ui:text-price-up'],
  ['down', '▼\u00a0+1.20%', 'ui:text-price-down'],
  ['flat', '+1.20%', 'ui:text-price-neutral'],
] as const)('shows %s with an arrow and a colour', (direction, shown, color) => {
  render(<ChangeBadge direction={direction} text="+1.20%" testID="change" />);
  const change = screen.getByTestId('change');
  expect(change.querySelector('[aria-hidden]')?.textContent).toBe(shown);
  expect(change.classList).toContain(color);
  expect(change.querySelector('bdi')?.dir).toBe('ltr');
});

it('does not read the arrow aloud', () => {
  render(<ChangeBadge direction="up" text="+1.20%" variant="pill" />);
  expect(screen.getByText('+1.20%').className).toContain('ui:sr-only');
});
