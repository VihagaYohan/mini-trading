import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { SectionHeader } from '.';
import { Divider } from '../Divider';
import { Spacer } from '../Spacer';

afterEach(cleanup);

it('is a level 2 heading with its "See all" link', async () => {
  const onPress = vi.fn();
  render(<SectionHeader title="Your watchlist" action={{ label: 'See all', onPress }} />);
  expect(screen.getByRole('heading', { level: 2, name: 'Your watchlist' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'See all' }));
  expect(onPress).toHaveBeenCalledOnce();
});

it('keeps dividers and spacers out of what screen readers read', () => {
  render(
    <>
      <Divider />
      <Spacer size="md" testID="spacer" />
    </>,
  );
  expect(screen.queryByRole('separator')).toBeNull();
  expect(screen.getByTestId('spacer')).toBeTruthy();
});
