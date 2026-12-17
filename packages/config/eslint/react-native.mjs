import globals from 'globals';
import { reactConfig } from './react-shared.mjs';

/** @type {import('eslint').Linter.Config[]} */
const config = [
  ...reactConfig({
    ...globals['shared-node-browser'],
    __DEV__: false,
    process: false,
    require: false,
  }),
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    ignores: ['**/*.config.{js,ts}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [{ group: ['react-dom', 'react-dom/*'], message: 'Not available on native.' }],
        },
      ],
      // Metro bundles assets through require('./logo.png').
      '@typescript-eslint/no-require-imports': [
        'error',
        { allow: ['\\.(png|jpe?g|gif|webp|svg|ttf|otf|json)$'] },
      ],
      // Type-checking has no DOM lib on native, but plain JS files would slip through.
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'sessionStorage'],
    },
  },
];

export default config;
