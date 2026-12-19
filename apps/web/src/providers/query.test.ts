import { expect, it } from 'vitest';

import { persistOptions } from './query';

const keep = (queryKey: unknown[], status = 'success') =>
  persistOptions.dehydrateOptions.shouldDehydrateQuery({ queryKey, state: { status } });

it('saves loaded CMS pages only: market data would be wrong at the next visit', () => {
  expect(keep(['page', 'home'])).toBe(true);
  expect(keep(['page', 'home'], 'pending')).toBe(false);
  expect(keep(['market', 'list'])).toBe(false);
});
