/* eslint-disable @typescript-eslint/no-require-imports */
const path = require('node:path');

const uiSource = path.resolve(__dirname, '../../packages/ui/src/index.ts');

/**
 * The app bundles @sarwa/ui from its source, as Jest does, never from a built `dist` that can lag
 * behind after a pull: a widget that only exists in source would otherwise be `undefined` at render.
 */
function withUiSource(resolveRequest) {
  return (context, moduleName, platform) =>
    moduleName === '@sarwa/ui'
      ? { type: 'sourceFile', filePath: uiSource }
      : (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);
}

module.exports = { uiSource, withUiSource };
