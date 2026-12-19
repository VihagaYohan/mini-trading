import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { type Design, MODES, tokenPath, toTokenTree } from '../src/design-tokens.mjs';
import { generate } from '../src/generate.mjs';
import { darkTheme, lightTheme } from '../generated/theme.js';

const design: Design = JSON.parse(
  readFileSync(new URL('../../../design/out/tokens.json', import.meta.url), 'utf8'),
);

/** Reads `--name: value` pairs from the rule that sets the given color-scheme. */
const cssTheme = (css: string, scheme: 'light' | 'dark') => {
  const block = css.split(`color-scheme: ${scheme};`)[1]?.split('}')[0] ?? '';
  return Object.fromEntries(
    [...block.matchAll(/(--mt-[\w-]+): ([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
};

let css: string;

beforeAll(async () => {
  css = (await generate(design))['tokens.css'];
});

describe('generated tokens', () => {
  it('carries every design variable into both CSS themes', () => {
    const count = Object.keys(design.variables).length;
    expect(Object.keys(cssTheme(css, 'light'))).toHaveLength(count);
    expect(Object.keys(cssTheme(css, 'dark'))).toHaveLength(count);
  });

  it('writes the design values with web units', () => {
    expect(cssTheme(css, 'light')).toMatchObject({
      '--mt-color-bg-surface-raised': '#ffffff',
      '--mt-space-0': '0px',
      '--mt-space-16': '16px',
      '--mt-radius-md': '8px',
      '--mt-motion-fast': '120ms',
      '--mt-font-size-title-lg': '2.25rem',
    });
    expect(cssTheme(css, 'dark')).toMatchObject({ '--mt-color-bg-surface-raised': '#193325' });
  });

  it('keeps opacity', () => {
    expect(cssTheme(css, 'light')['--mt-color-bg-overlay']).toBe('#0a140a99');
    expect(darkTheme.color.chartAreaTop).toBe('#3ddc8455');
    expect(darkTheme.color.chartAreaBottom).toBe('#3ddc8400');
  });

  it('gives native plain numbers and one font per script', () => {
    expect(lightTheme.space[16]).toBe(16);
    expect(lightTheme.fontSize.titleLg).toBe(36);
    expect(lightTheme.fontFamily.bodyArabic).toBe('IBM Plex Sans Arabic');
    const tokens = Object.values(lightTheme).flatMap((group) => Object.keys(group));
    const fonts = Object.keys(lightTheme.fontFamily);
    expect(tokens).toHaveLength(Object.keys(design.variables).length + fonts.length);
  });

  it('has no durations left to animate when the user prefers reduced motion', () => {
    const reduced = css.split('prefers-reduced-motion: reduce')[1];
    for (const speed of ['fast', 'base', 'slow']) {
      expect(reduced).toContain(`--mt-motion-${speed}: var(--mt-motion-reduced);`);
    }
  });
});

it('reads a slash in a design name as a dot', () => {
  expect(tokenPath('nav/selected')).toEqual(['color', 'nav', 'selected']);
  expect(tokenPath('brand.onSurface')).toEqual(['color', 'brand', 'onSurface']);
});

describe('design problems stop the build', () => {
  const withVariable = (name: string, values: Record<string, string | number>): Design => ({
    ...design,
    variables: { [name]: values },
  });

  it.each([
    ['an unknown group', withVariable('shadow.sm', { Light: 1, Dark: 1 }), /shadow\.sm/],
    ['a missing theme', withVariable('bg.canvas', { Light: '#ffffff' }), /bg\.canvas.*Dark/],
    ['a wrong type', withVariable('space.4', { Light: '4', Dark: 4 }), /space\.4.*number/],
    ['a font with no role', { ...design, fontFamilies: ['Papyrus'] }, /Papyrus/],
    [
      'two names for one token',
      {
        ...design,
        variables: {
          'nav.selected': { Light: '#ffffff', Dark: '#000000' },
          'nav/selected': { Light: '#ffffff', Dark: '#000000' },
        },
      },
      /nav\.selected.*nav\/selected/,
    ],
  ])('%s', (_case, broken, message) => {
    expect(() => MODES.map((mode) => toTokenTree(broken, mode))).toThrow(message);
  });
});

describe('contrast (WCAG AA for text, 4.5:1)', () => {
  const luminance = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
      const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [dark = 0, light = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (light + 0.05) / (dark + 0.05);
  };

  describe.each([
    ['light', lightTheme.color],
    ['dark', darkTheme.color],
  ])('%s', (_theme, color) => {
    const foregrounds = [
      'textPrimary',
      'textSecondary',
      'textMuted',
      'priceUp',
      'priceDown',
      'priceNeutral',
      'statusSuccess',
      'statusWarning',
      'statusDanger',
      'statusInfo',
    ] as const;
    const backgrounds = ['bgCanvas', 'bgSurface', 'bgSurfaceRaised'] as const;

    it.each(foregrounds)('%s is readable on every background', (foreground) => {
      for (const background of backgrounds) {
        const ratio = contrast(color[foreground], color[background]);
        expect(ratio, `on ${background}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('button labels and flashing prices are readable', () => {
      expect(contrast(color.brandOnPrimary, color.brandPrimary)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(color.brandOnPrimary, color.brandPrimaryPressed)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(color.priceUp, color.priceFlashUp)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(color.priceDown, color.priceFlashDown)).toBeGreaterThanOrEqual(4.5);
    });

    it('selected navigation and the brand card are readable', () => {
      expect(contrast(color.brandPrimary, color.navSelected)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(color.brandOnSurface, color.brandSurface)).toBeGreaterThanOrEqual(4.5);
    });
  });
});
