import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ConnectionStatus } from '.';

afterEach(cleanup);

it('keeps one live region, so that a change is heard', () => {
  const { rerender } = render(<ConnectionStatus status="connected" message="Offline" />);
  const region = screen.getByRole('status');
  expect(region.textContent).toBe('');
  const retry = { label: 'Retry', onPress: vi.fn() };
  rerender(<ConnectionStatus status="offline" message="Offline" retry={retry} />);
  expect(screen.getAllByRole('status')).toEqual([region]);
  expect(region.textContent).toContain('Offline');
  expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
});
