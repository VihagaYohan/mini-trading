// Node preset: the root config already sets Node globals and TypeScript rules.
import root from '../../../eslint.config.mjs';

/** @type {import('eslint').Linter.Config[]} */
const config = [
  ...root,
  {
    files: ['**/*.{ts,mts}'],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
];

export default config;
