// Layering rules from AGENTS.md (rules 1 and 2). See docs/adr/0003-*.md.

/**
 * Matches an npm package however dependency-cruiser reports it: resolved inside node_modules
 * (pnpm nests it under .pnpm/) or as the bare name when it cannot be resolved.
 * @param {string} names regex alternatives, e.g. 'pg|fastify'
 */
const npm = (names) => `(^|/node_modules/|^node_modules/)(${names})(/|$)`;

/**
 * Matches a workspace package by folder, or by name when its build output does not exist yet.
 * @param {string} folder
 * @param {string} name
 */
const workspace = (folder, name) => `^${folder}/|${npm(name)}`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-app-to-app',
      comment: 'Apps never import each other. Move shared code to packages/*.',
      severity: 'error',
      from: { path: '^apps/([^/]+)/' },
      to: {
        path: workspace('apps', '@mini/(?:api|mobile|web|cms)'),
        pathNot: [`^apps/$1/`, npm('@mini/$1')],
      },
    },
    {
      name: 'no-package-to-app',
      comment: 'Dependencies point from apps to packages, never the reverse.',
      severity: 'error',
      from: { path: '^packages/' },
      to: { path: workspace('apps', '@mini/(?:api|mobile|web|cms)') },
    },
    {
      name: 'ui-not-to-core',
      comment: 'The UI library is presentational: pass data in as props instead of using core.',
      severity: 'error',
      from: { path: '^packages/ui/' },
      to: { path: workspace('packages/core', '@mini/core') },
    },
    {
      name: 'ui-contracts-types-only',
      comment: 'The UI library may use contracts for types only (import type).',
      severity: 'error',
      from: { path: '^packages/ui/' },
      to: {
        path: workspace('packages/contracts', '@mini/contracts'),
        // 'unknown' = not resolvable (not installed or built), where type-only cannot be seen.
        dependencyTypesNot: ['type-only', 'unknown'],
      },
    },
    {
      name: 'core-stays-platform-neutral',
      comment: 'Core runs on web and native: inject platform APIs instead of importing them.',
      severity: 'error',
      // Tests may render the hooks.
      from: { path: '^packages/core/', pathNot: '^packages/core/test/' },
      to: {
        path: npm(
          'react-native|react-native-[^/]+|@react-native[^/]*/[^/]+|expo|expo-[^/]+|@expo/[^/]+|react-dom',
        ),
      },
    },
    {
      name: 'api-domain-is-pure',
      comment: 'The domain layer imports nothing but itself. Define a port in application instead.',
      severity: 'error',
      // Tests need a test runner.
      from: { path: '^apps/api/src/domain/', pathNot: '\\.test\\.ts$' },
      to: { pathNot: '^apps/api/src/domain/' },
    },
    {
      name: 'api-application-only-to-domain',
      comment:
        'Use cases know the domain and their ports. Adapters implement the ports with libraries, and app.ts wires them together.',
      severity: 'error',
      from: { path: '^apps/api/src/application/', pathNot: '\\.test\\.ts$' },
      to: { pathNot: '^apps/api/src/(application|domain)/' },
    },
  ],
  options: {
    // Build output must stay visible: built packages resolve to dist/, and excluding it would
    // silently switch the rules off.
    doNotFollow: {
      path: '(^|/)(node_modules|dist|dist-package|build|coverage|storybook-static|\\.expo|\\.turbo)/',
    },
    // Rules must also see `import type`, which disappears from compiled output.
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'require', 'node', 'default'],
    },
  },
};
