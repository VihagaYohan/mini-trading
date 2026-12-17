import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const script = fileURLToPath(new URL('../../../scripts/check-ui-rules.mjs', import.meta.url));
const cwd = mkdtempSync(join(tmpdir(), 'ui-rules-'));
mkdirSync(join(cwd, 'packages/ui'), { recursive: true });
afterAll(() => rmSync(cwd, { recursive: true }));

function check(code: string) {
  writeFileSync(join(cwd, 'packages/ui/Sample.tsx'), code);
  return spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
}

describe('check:ui-rules', () => {
  it.each([
    `const a = 'text-[13px]';`,
    `const a = 'ui:text-[length:13px]';`,
    `const a = 'md:-ms-[3px]';`,
    `const a = 'ui:start-[13px]';`,
    `const a = { fontSize: 13 };`,
    `const a = { fontSize: big ? 13 : 14 };`,
    `const a = <text fontSize={13} />;`,
    `const a = <text fontSize="13" />;`,
  ])('rejects the size in %s', (code) => {
    const { status, stderr } = check(code);
    expect(status).toBe(1);
    expect(stderr).toContain('size outside the scale');
  });

  it.each([
    `const a = 'ui:text-label ui:ms-1.5 ui:border-[1px] ui:w-[390px]';`,
    `const a = <text fontSize={theme.fontSize.caption} strokeWidth={2} />;`,
    `const a = { fontSize: theme.fontSize.label, flex: 1 };`,
    `const a = { fontSize: size2 };`,
  ])('accepts %s', (code) => {
    expect(check(code).stderr).toBe('');
  });

  it('rejects raw colours and hard-coded text', () => {
    expect(check(`const a = '#07351a';`).stderr).toContain('raw colour');
    expect(check(`const a = <Text>Buy now</Text>;`).stderr).toContain('hard-coded UI text');
  });
});
