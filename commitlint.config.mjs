export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      1,
      'always',
      [
        'api',
        'mobile',
        'web',
        'cms',
        'contracts',
        'core',
        'ui',
        'tokens',
        'config',
        'design',
        'ai',
        'ci',
        'docs',
        'deps',
        'repo',
      ],
    ],
  },
};
