import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compile } from 'tailwindcss';
import { expect, it } from 'vitest';
import preset from '../generated/tailwind-preset.js';

const css = readFileSync(new URL('../generated/tokens.css', import.meta.url), 'utf8');

async function compileClasses(classes: string[]) {
  const { build } = await compile('@import "tailwindcss"; @config "preset";', {
    loadStylesheet: async (id, base) => {
      const path = createRequire(import.meta.url).resolve(
        id === 'tailwindcss' ? 'tailwindcss/index.css' : id,
      );
      return { path, base, content: readFileSync(path, 'utf8') };
    },
    loadModule: async (_id, base) => ({ path: 'preset', base, module: preset }),
  });
  return build(classes);
}

it('only points at variables that tokens.css defines', () => {
  const used = [...JSON.stringify(preset).matchAll(/var\((--mt-[\w-]+)\)/g)].map(
    ([, name]) => name,
  );
  expect(used.length).toBeGreaterThan(50);
  expect(used.filter((name) => !css.includes(`${name}:`))).toEqual([]);
});

it('compiles token classes', async () => {
  const output = await compileClasses([
    'bg-bg-surface-raised',
    'text-price-up',
    'text-title-lg',
    'font-display',
    'rounded-md',
    'ps-4',
    'duration-fast',
  ]);
  for (const name of [
    'color-bg-surface-raised',
    'color-price-up',
    'font-size-title-lg',
    'font-display',
    'radius-md',
    'space-16',
    'motion-fast',
  ]) {
    expect(output).toContain(`var(--mt-${name})`);
  }
});

it('drops the default palette, so a colour outside the design does nothing', async () => {
  expect(await compileClasses(['bg-red-500'])).not.toContain('.bg-red-500');
});
