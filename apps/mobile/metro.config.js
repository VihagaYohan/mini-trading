/* eslint-disable @typescript-eslint/no-require-imports */
const { getPostHogExpoConfig } = require('posthog-react-native/metro');
const { withStorybook } = require('@storybook/react-native/metro/withStorybook');

const { withUiSource } = require('./metro.ui-source');

const projectRoot = __dirname;
const config = getPostHogExpoConfig(projectRoot);

config.resolver.resolveRequest = withUiSource(config.resolver.resolveRequest);

module.exports = withStorybook(config, {
  configPath: `${projectRoot}/.rnstorybook`,
  enabled: process.env.STORYBOOK_ENABLED === 'true',
  // Keep the full native Storybook UI available for story selection and toolbar checks.
  liteMode: false,
});
