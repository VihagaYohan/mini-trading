import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { cruise, type IConfiguration, type ICruiseResult } from 'dependency-cruiser';
import { afterAll, beforeAll, expect, it } from 'vitest';

// The config the repo really runs with, not only the shared rules.
const { forbidden, options } = createRequire(import.meta.url)(
  '../../../.dependency-cruiser.cjs',
) as IConfiguration;

let workspace: string;

const write = (path: string, content: string) => {
  const file = join(workspace, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};

/** Recreates what pnpm install + build leave behind: a linked package that points at dist. */
const buildPackage = (folder: string, name: string) => {
  const exports = { '.': { types: './dist/index.d.ts', default: './dist/index.js' } };
  write(`${folder}/package.json`, JSON.stringify({ name, type: 'module', exports }));
  write(`${folder}/dist/index.js`, 'export const value = 1;\n');
  write(`${folder}/dist/index.d.ts`, 'export declare const value = 1;\nexport type T = 1;\n');
  const link = join(workspace, 'packages/ui/node_modules', name);
  mkdirSync(dirname(link), { recursive: true });
  symlinkSync(join(workspace, folder), link, 'junction');
};

beforeAll(() => {
  workspace = realpathSync.native(mkdtempSync(join(tmpdir(), 'layering-')));
  buildPackage('packages/core', '@mini/core');
  buildPackage('packages/contracts', '@mini/contracts');
  buildPackage('apps/web', '@mini/web');
  write('packages/ui/src/core.ts', `export { value } from '@mini/core';\n`);
  write('packages/ui/src/app.ts', `export { value } from '@mini/web';\n`);
  write('packages/ui/src/contract-type.ts', `export type { T } from '@mini/contracts';\n`);
  write('packages/ui/src/contract-value.ts', `export { value } from '@mini/contracts';\n`);
});

afterAll(() => rmSync(workspace, { recursive: true, force: true }));

it('still catches violations when packages are installed and built', async () => {
  const { output } = await cruise(['.'], {
    ...options,
    baseDir: workspace,
    validate: true,
    ruleSet: { forbidden },
  });
  const { violations } = (output as ICruiseResult).summary;
  expect(violations.map((v) => `${v.rule.name}: ${v.from} -> ${v.to}`).sort()).toEqual([
    'no-package-to-app: packages/ui/src/app.ts -> apps/web/dist/index.d.ts',
    'ui-contracts-types-only: packages/ui/src/contract-value.ts -> packages/contracts/dist/index.d.ts',
    'ui-not-to-core: packages/ui/src/core.ts -> packages/core/dist/index.d.ts',
  ]);
}, 30_000);
