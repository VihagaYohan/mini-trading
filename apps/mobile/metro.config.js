/* eslint-disable @typescript-eslint/no-require-imports */
const { getPostHogExpoConfig } = require('posthog-react-native/metro');
const { withStorybook } = require('@storybook/react-native/metro/withStorybook');

const projectRoot = __dirname;
const config = getPostHogExpoConfig(projectRoot);

module.exports = withStorybook(config, {
  configPath: `${projectRoot}/.rnstorybook`,
  enabled: process.env.STORYBOOK_ENABLED === 'true',
  liteMode: true,
});
