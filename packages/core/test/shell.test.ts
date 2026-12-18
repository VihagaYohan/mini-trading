import { describe, expect, it } from 'vitest';

import { adaptiveNavigationOf } from '../src/shell';

describe('adaptiveNavigationOf', () => {
  it.each([
    ['compact', { surface: 'tabs', splitView: false }],
    ['medium', { surface: 'rail', splitView: false }],
    ['expanded', { surface: 'sidebar', splitView: true }],
  ] as const)('maps %s to its navigation surface', (sizeClass, expected) => {
    expect(adaptiveNavigationOf(sizeClass)).toEqual(expected);
  });
});
