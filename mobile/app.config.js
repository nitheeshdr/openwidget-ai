// Extends app.json (the release workflow bumps versions there) with the AdMob app ID from ads.config.json,
// or strips the proprietary plugins for the FOSS build (see foss.config.js).
const ads = require("./ads.config.json");
const { FOSS, PROPRIETARY } = require("./foss.config");

const GOOGLE_TEST_PUBLISHER = "ca-app-pub-3940256099942544";
const PLUGIN = "react-native-google-mobile-ads";

const pluginName = (p) => (Array.isArray(p) ? p[0] : p);

module.exports = ({ config }) => {
  if (FOSS) {
    // No Firebase or AdMob plugins and no google-services.json.
    const { googleServicesFile, ...android } = config.android;
    return { ...config, android, plugins: (config.plugins ?? []).filter((p) => !PROPRIETARY.includes(pluginName(p))) };
  }
  const { appId } = ads.production.android;
  if (appId && (!/^ca-app-pub-\d{16}~\d+$/.test(appId) || appId.startsWith(GOOGLE_TEST_PUBLISHER))) {
    throw new Error(`ads.config.json: production.android.appId "${appId}" is not a real AdMob app ID (ca-app-pub-…~…)`);
  }
  // The ads SDK crashes at launch without an app ID, so fall back to Google's test one.
  // A release build without real IDs never starts the SDK or requests ads (see src/ads/config.ts).
  const androidAppId = appId || ads.test.android.appId;
  const plugins = (config.plugins ?? []).filter((p) => pluginName(p) !== PLUGIN);
  return { ...config, plugins: [...plugins, [PLUGIN, { androidAppId, delayAppMeasurementInit: true }]] };
};
