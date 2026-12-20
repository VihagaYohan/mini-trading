import { expect, it } from '@jest/globals';

import { dateText } from './date-text';

const time = new Date(2026, 11, 20, 14, 30).getTime();

it('writes the date, and the time only when asked', () => {
  expect(dateText(time, 'en', false)).toMatch(/^Dec 20$/);
  expect(dateText(time, 'en', true)).toMatch(/^Dec 20, 2:30\sPM$/);
});

it('keeps Latin digits in Arabic', () => {
  expect(dateText(time, 'ar', false)).toMatch(/20/);
});
