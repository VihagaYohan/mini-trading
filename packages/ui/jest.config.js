/** Jest only for native: Vitest cannot load React Native. @type {import('jest').Config} */
export default {
  preset: '@react-native/jest-preset',
  testMatch: ['<rootDir>/src/**/*.native.test.tsx'],
  transform: {
    '\\.[jt]sx?$': ['babel-jest', { presets: ['module:@react-native/babel-preset'] }],
  },
  // Also matches packages inside pnpm's .pnpm folder.
  transformIgnorePatterns: ['/node_modules/(?!(\\.pnpm|react-native|@react-native)/)'],
  // The build output holds a second copy of package.json's exports.
  modulePathIgnorePatterns: ['<rootDir>/dist/'],
};
