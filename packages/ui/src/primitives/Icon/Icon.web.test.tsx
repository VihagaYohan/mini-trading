import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Icon, iconNames } from '.';

afterEach(cleanup);

it('is skipped by screen readers unless it has a label', () => {
  render(
    <>
      <Icon name="star" testID="plain" />
      <Icon name="star" accessibilityLabel="Saved" />
    </>,
  );
  expect(screen.getByTestId('plain').getAttribute('aria-hidden')).toBe('true');
  expect(screen.getByRole('img', { name: 'Saved' })).toBeTruthy();
});

it('turns around only the icons that point somewhere', () => {
  for (const name of iconNames) render(<Icon name={name} testID={name} />);
  const mirrored = iconNames.filter((name) =>
    screen.getByTestId(name).classList.contains('ui:[&:dir(rtl)]:-scale-x-100'),
  );
  expect(mirrored).toEqual(['back', 'forward', 'signOut']);
});
