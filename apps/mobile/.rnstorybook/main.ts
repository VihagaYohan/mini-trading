import type { StorybookConfig } from '@storybook/react-native';

const config: StorybookConfig = {
  // The same CSF files power the web and native Storybooks.
  stories: ['../../packages/ui/src/**/*.stories.tsx'],
  deviceAddons: [],
  features: {
    ondeviceActions: true,
    ondeviceBackgrounds: true,
    ondeviceControls: true,
  },
};

export default config;
