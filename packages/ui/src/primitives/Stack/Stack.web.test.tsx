import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Stack } from '.';

afterEach(cleanup);

it('takes its gaps from the tokens', () => {
  render(<Stack direction="row" gap={12} padding={4} testID="stack" />);
  const stack = screen.getByTestId('stack');
  expect(stack.className).toContain('ui:flex-row');
  expect(stack.getAttribute('style')).toContain('gap: var(--mt-space-12)');
  expect(stack.getAttribute('style')).toContain('padding: var(--mt-space-4)');
});

it('can be read aloud when it appears', () => {
  render(<Stack role="alert">Offline</Stack>);
  expect(screen.getByRole('alert').textContent).toBe('Offline');
});
