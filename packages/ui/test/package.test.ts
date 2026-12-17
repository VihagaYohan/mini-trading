// @vitest-environment node
// Checks dist/, which is what apps and npm consumers get. `pnpm test` at the root builds it first.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import manifest from '../package.json' with { type: 'json' };
import { publishedManifest } from '../scripts/stage.mjs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const entry = manifest.exports['.'];

const packagesIn = (code: string) =>
  [...code.matchAll(/(?:from|import)\s*\(?["']([^."'][^"']*)["']/g)].map(([, name]) => name);

it('gives Metro the native build and everyone else the web build', () => {
  const native = packagesIn(read(entry['react-native'].default));
  const web = packagesIn(read(entry.default));
  expect(new Set(native)).toEqual(
    new Set(['react', 'react/jsx-runtime', 'react-native', 'react-native-svg']),
  );
  expect(new Set(web)).toEqual(new Set(['react', 'react/jsx-runtime']));
  // Conditions are tried in order.
  expect(Object.keys(entry)[0]).toBe('react-native');
});

it('has types that need no private package', () => {
  for (const path of [entry.types, entry['react-native'].types]) {
    expect(new Set(packagesIn(read(path)))).toEqual(new Set(['react']));
  }
});

it('declares what it imports', () => {
  expect(manifest).not.toHaveProperty('dependencies');
  expect(Object.keys(manifest.peerDependencies)).toEqual([
    'react',
    'react-dom',
    'react-native',
    'react-native-svg',
  ]);
});

it('ships the tokens and every class that the components use', () => {
  const css = read('dist/styles.css');
  expect(css).toContain('--mt-color-bg-canvas:');
  expect(css).toMatch(/\[data-theme=["']?dark/);
  const classes = new Set(read(entry.default).match(/\bui:[^\s"'`]+/g));
  // Without this one, labels for screen readers would show on screen.
  expect(classes).toContain('ui:sr-only');
  expect(classes.size).toBeGreaterThan(30);
  for (const name of classes) {
    const selector = `.${name.replace(/[^\w-]/g, '\\$&')}`;
    // A longer name may start the same way, and variants go on with :hover and the like.
    const found = css.split(selector).slice(1);
    expect(
      found.some((rest) => /^[{,:[ >]/.test(rest)),
      name,
    ).toBe(true);
  }
});

it('leaves the page reset and all other class names to the app', () => {
  expect(read('dist/styles.css')).not.toMatch(/(^|[},])(\*|html|body|h1)[,{]/);
  const names = read('dist/styles.css').match(/(?<=^|[},])\.[a-z][^{,:\s]*/g) ?? [];
  expect(names.length).toBeGreaterThan(30);
  expect(names.filter((name) => !name.startsWith('.ui\\'))).toEqual([]);
});

it('is published under the scope of the repository owner, and never by accident', () => {
  expect(manifest.private).toBe(true);
  const published = publishedManifest(manifest, 'VihagaYohan');
  expect(published).toMatchObject({
    name: '@vihagayohan/sarwa-ui',
    exports: manifest.exports,
    publishConfig: { registry: 'https://npm.pkg.github.com', access: 'restricted' },
  });
  expect(JSON.stringify(published)).not.toContain('workspace:');
  expect(published).not.toHaveProperty('private');
});
