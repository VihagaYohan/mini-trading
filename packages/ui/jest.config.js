/** Jest only for native: Vitest cannot load React Native. @type {import('jest').Config} */
export default {
  preset: '@react-native/jest-preset',
  testMatch: ['<rootDir>/src/**/*.native.test.tsx'],
  transform: {
    '\\.[jt]sx?$': ['babel-jest', { presets: ['module:@react-native/babel-preset'] }],
  },
  // Also matches packages inside pnpm's .pnpm folder.
  transformIgnorePatterns: ['/node_modules/(?!(\\.pnpm|react-native[^/]*|@react-native[^/]*)/)'],
  // Its ESM build is what Metro takes, but Jest cannot load it.
  moduleNameMapper: {
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
  // The first test of a file loads and transforms React Native: 2 s on a fast computer with an
  // empty cache, over 5 s on a GitHub runner with two cores (Dialog failed so on main).
  testTimeout: 20_000,
  // The build output holds a second copy of package.json's exports.
  modulePathIgnorePatterns: ['<rootDir>/dist/'],
};
