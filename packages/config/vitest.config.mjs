import { defineConfig } from 'vitest/config';

// Top level only: test/fixtures contains a *.test.ts that is input for the layering rules.
export default defineConfig({ test: { include: ['test/*.test.ts'] } });
