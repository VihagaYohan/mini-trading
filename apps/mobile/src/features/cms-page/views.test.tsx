/**
 * @jest-environment node
 */
import { expect, it } from '@jest/globals';

import { views } from './registry';

it('has a component for every widget view', () => {
  for (const [name, view] of Object.entries(views)) {
    expect([name, typeof view]).toEqual([name, expect.stringMatching(/function|object/)]);
  }
});

// Jest reads @sarwa/ui from source; the app must too, or a stale `dist` hides new widgets.
it('bundles @sarwa/ui from its source, like the tests', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { uiSource, withUiSource } = require('../../../metro.ui-source.js') as {
    uiSource: string;
    withUiSource: (next: unknown) => (context: unknown, name: string, platform: string) => unknown;
  };
  const fallback = (_context: unknown, name: string) => ({ type: 'empty', name });
  const resolve = withUiSource(fallback);
  expect(uiSource).toMatch(/packages\/ui\/src\/index\.ts$/);
  expect(resolve({}, '@sarwa/ui', 'ios')).toEqual({ type: 'sourceFile', filePath: uiSource });
  expect(resolve({}, 'react', 'ios')).toEqual({ type: 'empty', name: 'react' });
});
