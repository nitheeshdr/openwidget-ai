<div align="center">

<img src="brand/logo-horizontal.svg" alt="OpenWidget AI" width="420" />

### Build your own widgets. Just describe them.

An open-source Android app where you **describe a widget and the AI builds it**, plus a built-in chat assistant. No login, no account.

[![License: MIT](https://img.shields.io/badge/license-MIT-0957D0.svg)](LICENSE)
![Platform](https://img.shields.io/badge/platform-Android-3DDC84?logo=android&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-58-000020?logo=expo&logoColor=white)
![Material 3 Expressive](https://img.shields.io/badge/Material%203-Expressive-6750A4)
![Next.js](https://img.shields.io/badge/backend-Next.js-000000?logo=nextdotjs&logoColor=white)

[Report a bug](https://github.com/nitheeshdr/openwidget-ai/issues) · [Releases](https://github.com/nitheeshdr/openwidget-ai/releases) · [Star the project](https://github.com/nitheeshdr/openwidget-ai)

</div>

---

<div align="center">

<img src="brand/playstore/out/feature-graphic.png" alt="OpenWidget AI: build your own widget" width="760" />

</div>

## Screenshots

<p align="center">
  <img src="brand/playstore/out/screenshot-1-build.png" alt="Create a widget with AI" width="18%" />
  <img src="brand/playstore/out/screenshot-2-widgets.png" alt="My widgets" width="18%" />
  <img src="brand/playstore/out/screenshot-3-templates.png" alt="Free templates" width="18%" />
  <img src="brand/playstore/out/screenshot-4-chat.png" alt="Chat assistant" width="18%" />
  <img src="brand/playstore/out/screenshot-5-plans.png" alt="Settings and plans" width="18%" />
</p>

<p align="center"><sub>Create with AI · My widgets · Free templates · Chat · Settings</sub></p>

---

## Features

- **Describe → widget.** Type "a countdown to my exam with a checklist" and get a working widget. Free templates need no AI call.
- **Safe by design.** Widgets are JSON, not code. The model fills a schema (`packages/shared`) and the app renders it with native components, so a prompt can never run code.
- **Home-screen widgets.** Pin any widget to the Android home screen.
- **Chat assistant** in the same app.
- **No login.** Each install gets an anonymous device ID and secret, kept in the secure keychain.
- **Pay your way.** Free plan, Pro subscription, one-time credit top-ups, or **bring your own API key** (OpenAI, Anthropic or Groq) for unlimited use.
- **Material 3 Expressive.** Stock Jetpack Compose components via `@expo/ui`, light/dark/auto theme, six color palettes (including wallpaper-based dynamic color) and three contrast levels.
- **Open source in the app.** Settings has Source code and GitHub stats, a Star button, and update checks against GitHub Releases.
- **Admin panel** at `/admin`: usage analytics, subscriptions, payments, and editable pricing.

## Repository layout

| Path | What |
|---|---|
| `mobile/` | Expo (React Native) Android app, package `com.setupsworks.openwidget` |
| `backend/` | Next.js API, Razorpay billing, admin panel, landing page (MongoDB) |
| `packages/shared/` | Widget spec (zod schema and types) used by both |
| `brand/`, `scripts/` | Logo sources and the icon generator (`npm run icons`) |

## Quick start

```bash
npm install
cp backend/.env.example backend/.env   # fill in the values below
npm run dev:backend                    # API + admin on http://localhost:3000
npm run dev:mobile                     # Expo dev server; press a for Android
npm run typecheck                      # both workspaces
npm run build                          # production build of the backend
```

On a physical phone set `EXPO_PUBLIC_API_URL=http://<your-LAN-ip>:3000`. The Android emulator uses `10.0.2.2` automatically. The app uses native Compose, so it needs a development build rather than Expo Go.

### Environment (`backend/.env`)

| Variable | Purpose |
|---|---|
| `MONGODB_URI`, `MONGODB_DB` | Database |
| `NVIDIA_API_KEY`, `NVIDIA_MODEL` | Server AI for Free, Pro and top-up users |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_TOKEN` | Admin sign-in and session signing |
| `APP_URL` | Public URL of the backend (used for Razorpay callbacks) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Billing |
| `BILLING_CURRENCY` | Defaults to `INR` |
| `DEV_FAKE_BILLING=1` | With no Razorpay keys, purchases apply instantly for testing |

## Deploying the backend (Vercel)

The backend deploys to Vercel from the repository root (the project's root directory is `backend`):

```
vercel link --project openwidget-ai
vercel env add MONGODB_URI production   # and the other variables from backend/.env.example
vercel deploy --prod
```

Do not set `DEV_FAKE_BILLING` in production. In MongoDB Atlas, allow connections from anywhere (Network Access → `0.0.0.0/0`), because Vercel has no fixed IPs.

## Crash reports and analytics (Firebase)

The app reports crashes to Firebase Crashlytics and usage to Firebase Analytics. Both follow the "Share anonymous usage" switch in Settings. They are native modules, so they need a development or release build (not Expo Go).

The Firebase project is `openwidget-ai-app`. Its app config `mobile/google-services.json` is not committed. For local builds, download it with `firebase apps:sdkconfig ANDROID <app-id> --project openwidget-ai-app --out mobile/google-services.json`. CI reads it from the `GOOGLE_SERVICES_JSON` secret (base64).

## Privacy

The privacy policy is the page `/privacy` of the backend (`backend/src/app/privacy/page.tsx`), served at https://widget.setups.works/privacy. Update it whenever the app collects something new.

## Security

- **Rate limits** live in MongoDB, so they hold across serverless instances. Admin login allows 8 tries per 15 minutes per address.
- **Admin sessions** are signed, expire after 8 hours, and use an `httpOnly`, `SameSite=Strict`, `__Host-` cookie. Writes made with the cookie must come from the same site. The raw `ADMIN_TOKEN` is only accepted in the `x-admin-token` header, for scripts.
- **Two-factor for the admin** is optional: set `ADMIN_TOTP_SECRET` (base32) and add the same secret to an authenticator app. The login then asks for a 6-digit code.
- **Headers:** HSTS, a strict Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, a referrer policy and a permissions policy. API responses are never cached.
- **Payments** are checked with Razorpay's signature on the server, and applied once per payment id.
- **App:** device tokens and your own API key live in the Android keystore (SecureStore). Android backup is off, and unused storage permissions are blocked.

## Releasing

Releases are built by GitHub Actions. Open **Actions → Release APK → Run workflow** and choose `patch`, `minor`, `major` or an exact version such as `1.4.0`. The workflow:

1. bumps `version` and `android.versionCode` in `mobile/app.json` (`scripts/bump-version.mjs`),
2. builds a release APK,
3. commits the bump, tags `vX.Y.Z` and pushes,
4. publishes a GitHub release with `OpenWidget-AI-X.Y.Z.apk` and its checksum.

Set these repository secrets to sign with your own key: `ANDROID_KEYSTORE_BASE64` (`base64 -i release.keystore`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Without them the APK is debug-signed, and can't update a build signed with a real key. Set the repository variable `API_URL` to your backend URL so the app talks to it.

The app's update check and the website's **Download** button both read the latest release, so a new release shows up without a deploy. `/download` on the backend serves the newest APK. While the repository is private, set `GITHUB_TOKEN` on the backend so it can fetch the file.

## Billing (Razorpay)

- **Pro** is a Razorpay Subscription (monthly, auto-renewing). A plan is created on first use for the current price and reused afterwards.
- **Top-ups** are one-time Razorpay Orders; credits never expire.
- **International payments.** The Billing page has a country picker. The server converts the INR prices set in the admin panel into the country's currency (USD, EUR, GBP, AUD, CAD, SGD, AED; rates and countries live in `backend/src/lib/countries.ts`) and creates the subscription or order in that currency. Enable International Payments and the extra currencies in the Razorpay dashboard first.
- The app pays with the Razorpay Android SDK (`react-native-razorpay`), then the server verifies the payment signature at `/api/billing/verify` and applies it once. The webhook is a backup if the app closes mid-payment.
- The SDK is a native module, so it needs a development build or release build, not Expo Go. In Expo Go, or in a build made before the SDK was added, the app falls back to Razorpay's hosted page in the browser.
- Cancelling keeps Pro until the paid period ends.
- Prices, credits per plan and per-action costs are editable in **Admin → Billing & subscriptions**. Defaults live in `backend/src/lib/plans.ts` (Free 30 credits and 6 widgets; Pro ₹399 for 1000 credits and 100 widgets; top-ups 200/₹149, 700/₹499, 2000/₹1199; chat costs 1 credit, widget 3).

**Webhook setup.** In the Razorpay dashboard, go to Settings → Webhooks and add `<APP_URL>/api/billing/webhook` with the same secret as `RAZORPAY_WEBHOOK_SECRET`. Enable `order.paid`, `payment_link.paid`, `subscription.activated`, `subscription.charged`, `subscription.cancelled`, `subscription.completed` and `subscription.halted`. Signatures are verified with HMAC-SHA256.

## FOSS build

Each GitHub release has a second APK, `OpenWidget-AI-FOSS-<version>.apk`, built without AdMob, Firebase (Analytics and Crashlytics) or the Razorpay SDK. It shows no ads, and paying, if you choose to, happens on a web page. It still uses the hosted backend and AI model for AI features, and sends the app's own anonymous usage events to that backend unless you switch "Usage analytics" off.

To build it yourself, in `mobile/`:

```bash
EXPO_PUBLIC_FOSS=1 npx expo prebuild --platform android --clean
EXPO_PUBLIC_FOSS=1 ./android/gradlew -p android assembleRelease
node ../scripts/check-foss-apk.mjs android/app/build/outputs/apk/release/app-release.apk
```

Both builds use the same package name, so one replaces the other.

## Updates

Copies installed from Google Play update through Play's in-app update screen (`mobile/modules/play-update`). Every other copy checks GitHub releases.

## Ads (AdMob)

Pro users never see ads. Free users see:

- **Banner** (320x50, or 728x90 on tablets): My widgets, Templates and Settings, except the Billing and Privacy pages. It is docked above the tab bar, so no content scrolls under it; keep it that way, and keep messages and buttons off ads (AdMob treats overlaps as causing accidental clicks).
- **Native:** My widgets (after the second row), Templates (after each of the first three sections) and the end of the Create start page. One ad is always loaded ahead (`mobile/src/ads/nativeStock.ts`). A slot gets a new ad only when its screen is opened again, at least a minute after the last one was seen.

Consent and loading start during the splash screen, using the plan the server gave last time.

- All IDs live in `mobile/ads.config.json`. Development builds always use Google's test IDs. Release builds use the `production` IDs, and show no ads while any of them is empty.
- The ads SDK is a native module. Expo Go shows labelled placeholders instead. For the test ads, connect a phone and run `npx expo prebuild --platform android`, then `npx expo run:android --device`, in `mobile/`.
- To get test ads in a release build on your own phone, add the device hash that the ads SDK prints in logcat to `testDeviceIds`. Never tap your own live ads.

## Updates from GitHub

The app checks the latest GitHub Release on launch (can be turned off in Settings → Updates). To ship an update, bump `version` in `mobile/app.json`, build the APK, and publish a release tagged `vX.Y.Z` with the `.apk` attached. Users get a notification and the Download button opens the APK.

Point the app at your fork with `EXPO_PUBLIC_GITHUB_REPO=owner/name`.

## Bring your own key

A user's OpenAI, Anthropic or Groq key (provider detected from its prefix) stays in the device keychain, is sent per request in `x-user-api-key`, and is never stored or logged. No credits are charged.

## Known limits

- **Store rules.** Google Play generally requires Play Billing for digital goods sold in the app. Razorpay suits sideloaded/GitHub distribution and web; move to Play Billing before a Play Store release.
- **Reinstall = new device.** With no login, a subscription is tied to the device ID. Add a restore mechanism before launch.
- Widget-count limits are enforced on the device; credits and AI are enforced on the server.
- Rate limiting is in-memory (single instance). Use Redis or Upstash when scaling.
- Android-only on purpose (stock Compose components).

## Contributing

Issues and pull requests are welcome. Run `npm run typecheck` before sending a PR.

## License

[MIT](LICENSE) © Setups Works
