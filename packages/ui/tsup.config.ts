import { defineConfig, type Options } from 'tsup';

/** `./Text` becomes Text.web.tsx or Text.native.tsx. */
const platform = (name: 'web' | 'native'): Options => ({
  entry: ['src/index.ts'],
  outDir: `dist/${name}`,
  format: 'esm',
  target: 'es2022',
  platform: 'neutral',
  tsconfig: name === 'web' ? 'tsconfig.json' : 'tsconfig.native.json',
  dts: true,
  clean: true,
  external: ['react', 'react/jsx-runtime', 'react-native'],
  // Private, so it has to be part of the package.
  noExternal: ['@sarwa/tokens'],
  esbuildOptions(options) {
    options.jsx = 'automatic';
    options.resolveExtensions = [`.${name}.tsx`, `.${name}.ts`, '.tsx', '.ts', '.js'];
  },
});

export default defineConfig([platform('web'), platform('native')]);
