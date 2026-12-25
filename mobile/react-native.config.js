// Native autolinking: the FOSS build does not compile the proprietary SDKs.
const { FOSS, PROPRIETARY } = require("./foss.config");

module.exports = {
  dependencies: FOSS ? Object.fromEntries(PROPRIETARY.map((name) => [name, { platforms: { android: null } }])) : {},
};
