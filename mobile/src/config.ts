/** True in the build without ads, Firebase or the Razorpay SDK (see foss.config.js). */
export const FOSS = process.env.EXPO_PUBLIC_FOSS === "1";

/** Project links. Set EXPO_PUBLIC_GITHUB_REPO="owner/name" to point the app at your repository. */
export const GITHUB_REPO = process.env.EXPO_PUBLIC_GITHUB_REPO ?? "nitheeshdr/openwidget-ai";
export const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;
export const GITHUB_ISSUES_URL = `${GITHUB_URL}/issues`;
export const GITHUB_RELEASES_URL = `${GITHUB_URL}/releases`;
export const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`;
