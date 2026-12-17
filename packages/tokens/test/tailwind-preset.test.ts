import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import postcss from 'postcss';
import { compile } from 'tailwindcss';
import tailwind3 from 'tailwindcss3';
import { describe, expect, it } from 'vitest';
import preset from '../generated/tailwind-preset.js';

const css = readFileSync(new URL('../generated/tokens.css', import.meta.url), 'utf8');

async function compileWithTailwind4(classes: string[]) {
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

/** NativeWind's stable release runs on Tailwind 3. */
async function compileWithTailwind3(classes: string[]) {
  const content = [{ raw: classes.join(' ') }];
  const plugin = tailwind3({ presets: [preset], content });
  return (await postcss([plugin]).process('@tailwind utilities;', { from: undefined })).css;
}

describe.each([
  ['Tailwind 3', compileWithTailwind3],
  ['Tailwind 4', compileWithTailwind4],
])('%s', (_version, compileWith) => {
  it.each([
    ['bg-bg-surface-raised', 'color-bg-surface-raised'],
    ['text-price-up', 'color-price-up'],
    ['text-title-lg', 'font-size-title-lg'],
    ['font-display', 'font-display'],
    ['rounded-md', 'radius-md'],
    ['ps-4', 'space-16'],
    ['duration-fast', 'motion-fast'],
  ])('compiles %s to its token', async (className, token) => {
    const rule = (await compileWith([className])).split(`.${className} {`)[1]?.split('}')[0];
    expect(rule).toContain(`var(--mt-${token})`);
  });

  it('drops the default palette, so a colour outside the design does nothing', async () => {
    expect(await compileWith(['bg-red-500'])).not.toContain('.bg-red-500');
  });
});
