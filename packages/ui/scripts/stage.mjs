// Usage: node scripts/stage.mjs <github owner>
// Writes the package as it is published to dist-package/. GitHub Packages accepts only the scope of
// the repository owner, so the copy gets another name. Code keeps importing @sarwa/ui (npm alias).
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

/**
 * @param {Record<string, unknown>} manifest
 * @param {string} owner
 */
export function publishedManifest(manifest, owner) {
  const rest = { ...manifest };
  for (const key of ['private', 'scripts', 'devDependencies']) delete rest[key];
  return {
    ...rest,
    name: `@${owner.toLowerCase()}/sarwa-ui`,
    publishConfig: { registry: 'https://npm.pkg.github.com', access: 'restricted' },
  };
}

async function main() {
  const owner = process.argv[2];
  if (!owner) throw new Error('Usage: node scripts/stage.mjs <github owner>');
  const root = new URL('../', import.meta.url);
  const pending = (await readdir(new URL('../../.changeset/', root))).filter(
    (file) => file.endsWith('.md') && file !== 'README.md',
  );
  if (pending.length) {
    throw new Error(`Run "pnpm changeset version" first. Not released yet: ${pending.join(', ')}`);
  }
  const manifest = publishedManifest(
    JSON.parse(await readFile(new URL('package.json', root), 'utf8')),
    owner,
  );
  const out = new URL('dist-package/', root);
  await rm(out, { recursive: true, force: true });
  await mkdir(out);
  for (const path of ['dist', 'CHANGELOG.md']) {
    await cp(new URL(path, root), new URL(path, out), { recursive: true });
  }
  await writeFile(new URL('package.json', out), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Staged ${manifest.name}@${manifest.version}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
