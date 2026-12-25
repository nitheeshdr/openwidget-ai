// The FOSS build (EXPO_PUBLIC_FOSS=1) leaves these proprietary SDKs out of both the native app and the JS bundle.
module.exports = {
  FOSS: process.env.EXPO_PUBLIC_FOSS === "1",
  PROPRIETARY: [
    "@react-native-firebase/analytics",
    "@react-native-firebase/app",
    "@react-native-firebase/crashlytics",
    "react-native-google-mobile-ads",
    "react-native-razorpay",
  ],
};
