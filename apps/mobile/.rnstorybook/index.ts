// Keep this import first: it installs Storybook's React Native polyfills.
import { view } from './storybook.requires';

const StorybookUIRoot = view.getStorybookUI({
  shouldPersistSelection: false,
});

export default StorybookUIRoot;
