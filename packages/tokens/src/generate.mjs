import StyleDictionary from 'style-dictionary';
import { MODES, toTokenTree } from './design-tokens.mjs';
import {
  HEADER,
  cssDeclarations,
  cssFontDeclarations,
  cssVariable,
  nativeTheme,
  tailwindTheme,
} from './formats.mjs';

/** @param {unknown} value */
const json = (value) => JSON.stringify(value, null, 2);

/**
 * Runs Style Dictionary for one theme and returns each format's output by file name.
 * @param {import('./design-tokens.mjs').Design} design
 * @param {typeof MODES[number]} mode
 * @returns {Promise<Record<string, string>>}
 */
async function runMode(design, mode) {
  const dictionary = new StyleDictionary({
    tokens: toTokenTree(design, mode),
    log: { verbosity: 'silent', warnings: 'error' },
    hooks: {
      formats: {
        css: ({ dictionary: { allTokens } }) => cssDeclarations(allTokens),
        preset: ({ dictionary: { allTokens } }) => json(tailwindTheme(allTokens)),
        native: ({ dictionary: { allTokens } }) => json(nativeTheme(allTokens)),
      },
    },
    platforms: {
      all: {
        transforms: ['name/kebab'],
        files: ['css', 'preset', 'native'].map((format) => ({ destination: format, format })),
      },
    },
  });
  const outputs = await dictionary.formatPlatform('all');
  return Object.fromEntries(
    outputs.map(({ destination, output }) => [String(destination), String(output)]),
  );
}

/**
 * @param {import('./design-tokens.mjs').Design} design
 * @returns {Promise<Record<'tokens.css' | 'tailwind-preset.js' | 'theme.ts', string>>}
 */
export async function generate(design) {
  const [light, dark] = await Promise.all(MODES.map((mode) => runMode(design, mode)));
  if (!light || !dark) throw new Error('Both themes are required');

  const reduced = cssVariable(['motion', 'reduced']);
  const durations = ['fast', 'base', 'slow']
    .map((speed) => `    ${cssVariable(['motion', speed])}: var(${reduced});`)
    .join('\n');

  return {
    'tokens.css': `/* ${HEADER} */
:root {
${cssFontDeclarations()}
}

:root,
[data-theme='light'] {
  color-scheme: light;
${light.css}
}

[data-theme='dark'] {
  color-scheme: dark;
${dark.css}
}

@media (prefers-reduced-motion: reduce) {
  :root,
  [data-theme] {
${durations}
  }
}
`,
    'tailwind-preset.js': `// ${HEADER}
/**
 * Works with Tailwind 3 (\`presets\`) and Tailwind 4 (\`@config\`). Needs tokens.css on the page.
 * NativeWind cannot read tokens.css: it also needs the values through its vars() helper.
 */
export default {
  darkMode: /** @type {['selector', string]} */ (['selector', '[data-theme="dark"]']),
  theme: ${light.preset},
};
`,
    'theme.ts': `// ${HEADER}
export const lightTheme = ${light.native};

export type Theme = typeof lightTheme;

export const darkTheme: Theme = ${dark.native};
`,
  };
}
