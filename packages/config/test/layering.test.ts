import { fileURLToPath } from 'node:url';
import { cruise, type ICruiseResult } from 'dependency-cruiser';
import { beforeAll, describe, expect, it } from 'vitest';
import layering from '../dependency-cruiser/index.cjs';

const fixtures = fileURLToPath(new URL('./fixtures', import.meta.url));

describe('layering rules', () => {
  let violations: string[];
  let cruised: string[];

  beforeAll(async () => {
    const { forbidden, options } = layering;
    const { output } = await cruise(['apps', 'packages'], {
      ...options,
      baseDir: fixtures,
      validate: true,
      ruleSet: { forbidden },
    });
    const result = output as ICruiseResult;
    cruised = result.modules.map((module) => module.source);
    violations = result.summary.violations.map((v) => `${v.rule.name}: ${v.from} -> ${v.to}`);
  }, 30_000);

  const violationsOf = (rule: string) =>
    violations
      .filter((violation) => violation.startsWith(`${rule}: `))
      .map((violation) => violation.slice(rule.length + 2))
      .sort();

  it('stops apps importing each other', () => {
    expect(violationsOf('no-app-to-app')).toEqual([
      'apps/web/src/bad-app-by-name.ts -> @mini/mobile',
      'apps/web/src/bad-app-by-path.ts -> apps/mobile/src/index.ts',
    ]);
  });

  it('keeps feature folders private behind their index', () => {
    expect(violationsOf('feature-through-its-index')).toEqual([
      'apps/web/src/app/bad-deep.ts -> apps/web/src/features/markets/MarketRow.ts',
      'apps/web/src/features/watchlist/bad-deep.ts -> apps/web/src/features/markets/MarketRow.ts',
    ]);
  });

  it('stops packages importing apps', () => {
    expect(violationsOf('no-package-to-app')).toEqual([
      'packages/contracts/src/bad-app-by-name.ts -> @mini/api',
      'packages/contracts/src/bad-app-by-path.ts -> apps/web/src/label.ts',
    ]);
  });

  it('stops ui importing core, even for types', () => {
    expect(violationsOf('ui-not-to-core')).toEqual([
      'packages/ui/src/bad-core-by-name.ts -> @mini/core',
      'packages/ui/src/bad-core-by-path.ts -> packages/core/src/index.ts',
    ]);
  });

  it('lets ui import contracts for types only', () => {
    expect(violationsOf('ui-contracts-types-only')).toEqual([
      'packages/ui/src/bad-contract-value.ts -> packages/contracts/src/index.ts',
    ]);
  });

  it('keeps core free of React Native, Expo and the DOM renderer', () => {
    expect(violationsOf('core-stays-platform-neutral')).toEqual([
      'packages/core/src/bad-dom.ts -> react-dom/client',
      'packages/core/src/bad-native.ts -> @expo/vector-icons',
      'packages/core/src/bad-native.ts -> @react-native-async-storage/async-storage',
      'packages/core/src/bad-native.ts -> expo-secure-store',
      'packages/core/src/bad-native.ts -> react-native',
      'packages/core/src/bad-native.ts -> react-native-mmkv',
    ]);
  });

  it('lets the API domain import only itself', () => {
    expect(violationsOf('api-domain-is-pure')).toEqual([
      'apps/api/src/domain/bad-imports.ts -> @fastify/cors',
      'apps/api/src/domain/bad-imports.ts -> apps/api/src/adapters/out/stock-table.ts',
      'apps/api/src/domain/bad-imports.ts -> apps/api/src/application/list-stocks.ts',
      'apps/api/src/domain/bad-imports.ts -> drizzle-orm/pg-core',
      'apps/api/src/domain/bad-imports.ts -> fastify',
      'apps/api/src/domain/bad-imports.ts -> google-auth-library',
      'apps/api/src/domain/bad-imports.ts -> pg',
    ]);
  });

  it('lets API use cases import only the domain', () => {
    expect(violationsOf('api-application-only-to-domain')).toEqual([
      'apps/api/src/application/bad-adapter.ts -> @mini/contracts',
      'apps/api/src/application/bad-adapter.ts -> apps/api/src/adapters/out/stock-table.ts',
      'apps/api/src/application/bad-adapter.ts -> fastify',
    ]);
  });

  it('accepts every allowed import', () => {
    expect(cruised).toContain('packages/ui/src/props.ts');
    expect(violations.filter((violation) => !violation.includes('/bad-'))).toEqual([]);
  });

  // Fixtures cannot contain node_modules (git-ignored), so check installed paths on the pattern.
  it.each([
    ['node_modules/expo/build/Expo.js', true],
    ['node_modules/.pnpm/react-native@0.80.0/node_modules/react-native/index.js', true],
    ['node_modules/.pnpm/react@19.0.0/node_modules/react/index.js', false],
    ['packages/core/src/expo.ts', false],
  ])('matches installed packages by exact name: %s', (path, forbidden) => {
    const rule = layering.forbidden?.find(({ name }) => name === 'core-stays-platform-neutral');
    const pattern = rule && 'to' in rule ? String(rule.to.path) : '';
    expect(pattern).not.toBe('');
    expect(new RegExp(pattern).test(path)).toBe(forbidden);
  });
});
