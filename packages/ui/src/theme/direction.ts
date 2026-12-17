import type { Tone } from './tones.types';

/** Which way a price went. `flat` when the change rounds to zero. */
export type Direction = 'up' | 'down' | 'flat';

export const directionTones = {
  up: 'up',
  down: 'down',
  flat: 'neutral',
} as const satisfies Record<Direction, Tone>;
