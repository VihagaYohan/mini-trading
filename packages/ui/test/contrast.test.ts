import { darkTheme, lightTheme, type Theme } from '@sarwa/tokens';
import { describe, expect, it } from 'vitest';
import { TINT } from '../src/internal/alpha';

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const luminance = (rgb: number[]) =>
  rgb
    .map((value) => value / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0);
const contrast = (a: number[], b: number[]) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light! + 0.05) / (dark! + 0.05);
};
const tint = (color: string, behind: string) =>
  channels(color).map((value, i) => value * TINT + channels(behind)[i]! * (1 - TINT));

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as [string, Theme][])('text on the colours behind it, %s', (_, { color }) => {
  it.each([
    ['primary button', color.brandOnPrimary, color.brandPrimary],
    ['pressed primary button', color.brandOnPrimary, color.brandPrimaryPressed],
    ['danger button', color.textInverse, color.statusDanger],
    ['ghost button, pressed', color.brandPrimary, color.borderSubtle],
    ['neutral badge', color.textSecondary, color.borderSubtle],
    ['selected list item', color.textPrimary, color.priceFlashUp],
    ['subtitle of the selected list item', color.textMuted, color.priceFlashUp],
  ])('%s', (_name, text, behind) => {
    expect(contrast(channels(text), channels(behind))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['statusSuccess', 'statusWarning', 'statusDanger', 'statusInfo'] as const)(
    '%s on its own tint',
    (name) => {
      for (const behind of [color.bgSurface, color.bgCanvas]) {
        expect(contrast(channels(color[name]), tint(color[name], behind))).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    },
  );
});
