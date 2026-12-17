import react from '@mini/config/eslint/react';
import native from '@mini/config/eslint/react-native';
import { defineConfig } from 'eslint/config';

const isNative = ['**/*.native.{ts,tsx}', '**/*.native.test.tsx'];

export default defineConfig([
  { ignores: isNative, files: ['**/*'], extends: [react] },
  { files: isNative, extends: [native] },
  {
    files: ['**/*.native.test.tsx'],
    languageOptions: { globals: { describe: false, it: false, expect: false } },
  },
]);
