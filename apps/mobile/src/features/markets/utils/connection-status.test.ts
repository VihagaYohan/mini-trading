import { expect, it } from '@jest/globals';

import { connectionStatus } from './connection-status';

it('is live only when the socket is connected', () => {
  expect(connectionStatus('connected', false)).toBe('connected');
});

it('keeps a cached list usable while the socket is down', () => {
  expect(connectionStatus('disconnected', true)).toBe('offline');
  expect(connectionStatus('connecting', false)).toBe('reconnecting');
});
