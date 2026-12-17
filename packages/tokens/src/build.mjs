// Usage: node src/build.mjs. Reads design/out/tokens.json and writes generated/*.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { generate } from './generate.mjs';

const design = JSON.parse(
  await readFile(new URL('../../../design/out/tokens.json', import.meta.url), 'utf8'),
);
const outDir = new URL('../generated/', import.meta.url);
const files = await generate(design);

await mkdir(outDir, { recursive: true });
for (const [name, content] of Object.entries(files)) {
  await writeFile(new URL(name, outDir), content);
}
console.log(`Wrote ${Object.keys(files).join(', ')} to ${fileURLToPath(outDir)}`);
