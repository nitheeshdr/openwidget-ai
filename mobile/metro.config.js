const { getDefaultConfig } = require("expo/metro-config");
const { FOSS, PROPRIETARY } = require("./foss.config");

const config = getDefaultConfig(__dirname);

if (FOSS) {
  // Separate cache, so code transformed for one flavor is never reused in the other.
  config.cacheVersion = `${config.cacheVersion ?? ""}-foss`;
  const resolve = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, name, platform) => {
    if (PROPRIETARY.some((p) => name === p || name.startsWith(`${p}/`))) return { type: "empty" };
    return (resolve ?? context.resolveRequest)(context, name, platform);
  };
}

module.exports = config;
