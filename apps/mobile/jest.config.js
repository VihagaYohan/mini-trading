/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/*.test.ts?(x)'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@mini/core/(.*)$': '<rootDir>/../../packages/core/src/$1',
    '^@sarwa/ui$': '<rootDir>/../../packages/ui/src/index.ts',
    '^lucide-react-native$':
      '<rootDir>/../../packages/ui/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
  modulePathIgnorePatterns: ['<rootDir>/dist/'],
  testTimeout: 20_000,
};
