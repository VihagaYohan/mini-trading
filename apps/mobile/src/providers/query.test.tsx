import { expect, it, jest } from '@jest/globals';

import { persistOptions } from './query';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => ({ addEventListener: () => () => {} }));

const keep = (queryKey: unknown[], status = 'success') =>
  persistOptions.dehydrateOptions.shouldDehydrateQuery({ queryKey, state: { status } });

it('saves loaded CMS pages only: market data would be wrong at the next launch', () => {
  expect(keep(['page', 'home'])).toBe(true);
  expect(keep(['page', 'home'], 'error')).toBe(false);
  expect(keep(['market', 'list'])).toBe(false);
  expect(keep(['watchlist'])).toBe(false);
});

it('drops saved pages when the page schema changes', () => {
  expect(persistOptions.buster).toBe('1');
});
