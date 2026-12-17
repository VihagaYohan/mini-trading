import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Avatar } from '.';
import { initialsOf } from './Avatar.types';

afterEach(cleanup);

it('takes one letter of the first two words, in any script', () => {
  expect(['Maya Ali', ' aapl ', 'مايا علي', 'A B C', '𝒜pple'].map(initialsOf)).toEqual([
    'MA',
    'A',
    'مع',
    'AB',
    '𝒜',
  ]);
});

it('shows the initials when the image fails, and tries a new image', () => {
  const { rerender, container } = render(<Avatar name="AAPL" imageUrl="https://x.test/a.png" />);
  const image = () => container.querySelector('img');
  expect(container.textContent).toBe('');
  fireEvent.error(image()!);
  expect(image()).toBeNull();
  expect(container.textContent).toBe('A');
  rerender(<Avatar name="AAPL" imageUrl="https://x.test/b.png" />);
  expect(image()?.getAttribute('src')).toBe('https://x.test/b.png');
});

it('is skipped by screen readers unless it has a label', () => {
  render(
    <>
      <Avatar name="AAPL" testID="plain" />
      <Avatar accessibilityLabel="Guest" />
    </>,
  );
  expect(screen.getByTestId('plain').getAttribute('aria-hidden')).toBe('true');
  expect(screen.getByRole('img', { name: 'Guest' })).toBeTruthy();
});
