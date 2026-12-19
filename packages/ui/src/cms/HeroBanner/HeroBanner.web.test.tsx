import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { HeroBanner } from '.';

afterEach(cleanup);

it('opens the page with its level 1 heading and one action', async () => {
  const onPress = vi.fn();
  render(
    <HeroBanner
      title="Investing basics"
      body="Follow a few companies."
      action={{ label: 'Browse', onPress }}
    />,
  );
  expect(screen.getByRole('heading', { level: 1, name: 'Investing basics' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Browse' }));
  expect(onPress).toHaveBeenCalledOnce();
});

it('shows a CMS image lazily, with its text alternative', () => {
  render(
    <HeroBanner title="Basics" image={{ url: 'https://example.com/a.png', alt: 'A chart' }} />,
  );
  const image = screen.getByRole('img', { name: 'A chart' });
  expect(image.getAttribute('loading')).toBe('lazy');
});
