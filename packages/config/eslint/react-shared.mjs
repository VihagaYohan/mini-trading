// Rules common to React on web and native. Not exported: use the react or react-native preset.
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import root from '../../../eslint.config.mjs';

/** The root config turns Node globals on everywhere; app code must not rely on them. */
const withoutNodeGlobals = Object.fromEntries(
  Object.keys(globals.node).map((name) => [name, 'off']),
);

/**
 * @param {Record<string, boolean>} platformGlobals
 * @returns {import('eslint').Linter.Config[]}
 */
export function reactConfig(platformGlobals) {
  return [
    ...root,
    {
      files: ['**/*.{ts,tsx,js,jsx}'],
      plugins: { react, 'react-hooks': reactHooks },
      settings: { react: { version: 'detect' } },
      languageOptions: {
        parserOptions: { ecmaFeatures: { jsx: true } },
        globals: { ...withoutNodeGlobals, ...platformGlobals },
      },
      rules: {
        ...react.configs.flat.recommended?.rules,
        ...react.configs.flat['jsx-runtime']?.rules,
        'react/prop-types': 'off',
        'react-hooks/rules-of-hooks': 'error',
        'react-hooks/exhaustive-deps': 'error',
        '@typescript-eslint/consistent-type-imports': 'error',
      },
    },
    {
      // Tool configs (Vite, Metro, Babel) run in Node, often as CommonJS.
      files: ['**/*.config.{js,cjs,mjs,ts}'],
      languageOptions: { globals: globals.node },
      rules: { '@typescript-eslint/no-require-imports': 'off' },
    },
  ];
}
