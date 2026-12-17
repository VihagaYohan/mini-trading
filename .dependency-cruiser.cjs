const layering = require('./packages/config/dependency-cruiser/index.cjs');

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  ...layering,
  options: {
    ...layering.options,
    // These fixtures break the rules on purpose.
    exclude: { path: '^packages/config/test/fixtures/' },
  },
};
