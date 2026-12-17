import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Tests of the web implementation and of the built package. jest.config.js runs the native ones.
export default defineConfig({
  plugins: [react()],
  resolve: { extensions: ['.web.tsx', '.web.ts', '.tsx', '.ts', '.mjs', '.js', '.json'] },
  test: {
    environment: 'happy-dom',
    include: ['{src,test}/**/*.test.{ts,tsx}'],
    exclude: ['**/*.native.test.tsx'],
  },
});
