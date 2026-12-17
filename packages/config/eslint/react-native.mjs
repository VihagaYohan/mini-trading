import globals from 'globals';
import { reactConfig } from './react-shared.mjs';

/** @type {import('eslint').Linter.Config[]} */
const config = [
  ...reactConfig({ ...globals['shared-node-browser'], __DEV__: false, process: false }),
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [{ name: 'react-dom', message: 'react-dom does not exist on native.' }] },
      ],
      // Type-checking has no DOM lib on native, but plain JS files would slip through.
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'sessionStorage'],
    },
  },
];

export default config;
