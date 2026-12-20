import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { PageHeader } from '.';

it('renders the title as the level-1 heading', () => {
  render(<PageHeader title="Good morning" mark testID="header" />);
  expect(screen.getByRole('heading', { level: 1, name: 'Good morning' })).toBeTruthy();
  expect(screen.getByTestId('header-mark')).toBeTruthy();
});
