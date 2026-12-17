import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Badge } from '.';

afterEach(cleanup);

it('says its status in words', () => {
  render(<Badge label="Failed" tone="danger" icon="error" testID="badge" />);
  const badge = screen.getByTestId('badge');
  expect(badge.textContent).toBe('Failed');
  expect(badge.classList).toContain('ui:bg-status-danger/10');
  expect(screen.getByText('Failed').className).toContain('ui:text-status-danger');
});
