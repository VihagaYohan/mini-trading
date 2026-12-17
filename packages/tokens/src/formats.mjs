// Style Dictionary formats: one per output. Tokens arrive with `path` and `value`.
import { fontFamily, webFontStack } from './fonts.mjs';

/** @typedef {import('style-dictionary/types').TransformedToken} Token */

export const HEADER = 'Generated from the design by `pnpm tokens:sync`. Do not edit.';

/** @param {string} text */
const kebab = (text) => text.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
/** @param {string[]} parts */
const camel = ([first = '', ...rest]) =>
  first + rest.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('');

/** @param {string[]} path */
export const cssVariable = (path) => `--mt-${path.map(kebab).join('-')}`;

/** @param {Token} token */
function cssValue({ path, value }) {
  switch (path[0]) {
    case 'fontSize':
      return `${value / 16}rem`;
    case 'motion':
      return `${value}ms`;
    case 'space':
    case 'radius':
      // Zero keeps its unit: calc() rejects a bare 0 as a length.
      return `${value}px`;
    default:
      return String(value);
  }
}

/** @param {Token[]} tokens */
export const cssDeclarations = (tokens) =>
  tokens.map((token) => `  ${cssVariable(token.path)}: ${cssValue(token)};`).join('\n');

/** @param {string[]} stack */
const cssFont = (stack) => stack.map((name) => (/\s/.test(name) ? `'${name}'` : name)).join(', ');

export const cssFontDeclarations = () =>
  Object.entries(webFontStack)
    .map(([role, stack]) => `  ${cssVariable(['font', role])}: ${cssFont(stack)};`)
    .join('\n');

/**
 * Tailwind keys → CSS variables, so one class works in every theme.
 * @param {Token[]} tokens
 */
export function tailwindTheme(tokens) {
  /** @param {string} category @param {(path: string[], value: number) => string} key */
  const pick = (category, key) =>
    Object.fromEntries(
      tokens
        .filter(({ path }) => path[0] === category)
        .map(({ path, value }) => [key(path.slice(1), value), `var(${cssVariable(path)})`]),
    );
  /** @param {string[]} path */
  const name = (path) => path.map(kebab).join('-');

  return {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      inherit: 'inherit',
      ...pick('color', name),
    },
    fontSize: pick('fontSize', name),
    fontFamily: {
      // Tailwind's base styles use `sans` for the page.
      sans: `var(${cssVariable(['font', 'body'])})`,
      ...Object.fromEntries(
        Object.keys(webFontStack).map((role) => [role, `var(${cssVariable(['font', role])})`]),
      ),
    },
    borderRadius: { none: '0', ...pick('radius', name) },
    extend: {
      // Tailwind counts in steps of 4 px: p-4 is space.16.
      spacing: pick('space', (_path, value) => String(value / 4)),
      transitionDuration: pick('motion', name),
    },
  };
}

/** @param {Token[]} tokens */
export function nativeTheme(tokens) {
  /** @type {Record<string, Record<string, string | number>>} */
  const theme = {};
  for (const { path, value } of tokens) {
    const [category = '', ...rest] = path;
    (theme[category] ??= {})[camel(rest)] = value;
  }
  return { ...theme, fontFamily };
}
