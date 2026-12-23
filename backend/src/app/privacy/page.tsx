import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "../admin/Logo";
import { pageMetadata } from "@/lib/seo";
import "../landing.css";
import "./privacy.css";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy | OpenWidget AI",
  description: "What OpenWidget AI collects, why, who it is shared with and how to delete it. No account, optional anonymous analytics, and a delete-all-data button.",
  path: "/privacy",
});

const UPDATED = "23 December 2026";

export default function Privacy() {
  return (
    <main className="pv">
      <Link href="/" className="top">
        <Logo size={28} />
        <span>OpenWidget AI</span>
      </Link>

      <h1>Privacy Policy</h1>
      <p className="meta">Last updated {UPDATED}</p>

      <p>
        OpenWidget AI (“the app”, package <code>com.setupsworks.openwidget</code>) is made by <b>Setups Works</b> (“we”, “us”). This page explains what the app
        collects, why, who receives it, and how you can delete it. The short version: there are no accounts, the Free plan shows ads from Google, Pro has no ads, and we never sell your data.
      </p>

      <h2>What stays on your phone</h2>
      <ul>
        <li>Your widgets, their settings and progress (for example a water counter).</li>
        <li>Your chat and build history.</li>
        <li>Your preferences (theme, accent colour, update and usage settings).</li>
        <li>An API key, only if you choose to add your own. It is kept in Android’s secure storage.</li>
      </ul>
      <p>Android backup is turned off for the app, so this data is not copied to Google Drive. Uninstalling the app removes it.</p>

      <h2>What we collect on our server</h2>
      <p>You never sign up. On first launch the app creates a random device ID and secret. The server keeps only a hash of the secret.</p>
      <table>
        <thead><tr><th>Data</th><th>Why</th><th>Kept</th></tr></thead>
        <tbody>
          <tr><td>Random device ID, platform, app version, first and last seen time</td><td>Recognise your install, apply your plan and credits, count active users</td><td>Until you delete your data</td></tr>
          <tr><td>Plan, credit balance, subscription status</td><td>Run the free plan, Pro and top-ups</td><td>Until you delete your data</td></tr>
          <tr><td>AI usage: type of request (widget or chat), model provider, token counts, credits used</td><td>Meter credits, prevent abuse, control costs</td><td>Until you delete your data</td></tr>
          <tr><td>Anonymous app events, such as screens opened and “widget added”. They contain no names, emails or message text</td><td>Understand which features are used</td><td>180 days, then deleted automatically</td></tr>
          <tr><td>Payment records: Razorpay payment ID, amount, currency, date</td><td>Apply purchases, handle refunds, keep accounting records</td><td>As required for financial records, even after you delete other data</td></tr>
        </tbody>
      </table>
      <p>
        <b>Your prompts and chat messages are not stored by us.</b> They are sent to the AI provider to produce a reply and are not saved in our database. Only the usage
        counts above are recorded.
      </p>

      <h2>Who receives data</h2>
      <ul>
        <li>
          <b>AI providers.</b> The text you type in Build and Chat is sent through our server to an AI model (currently NVIDIA’s hosted API) so it can answer. If you add your own API key,
          your requests go to the provider that key belongs to (OpenAI, Anthropic or Groq) and your key is passed through only for that request. We do not store or log it. Please avoid putting
          sensitive personal information in prompts.
        </li>
        <li>
          <b>Razorpay</b> processes payments. Card, UPI and bank details are entered in Razorpay’s checkout and are never seen or stored by us. See{" "}
          <a href="https://razorpay.com/privacy/" rel="noopener noreferrer">Razorpay’s privacy policy</a>.
        </li>
        <li>
          <b>Google Firebase</b> (Analytics and Crashlytics) receives anonymous usage events, crash reports and device details such as model, Android version and a Firebase installation ID. See{" "}
          <a href="https://policies.google.com/privacy" rel="noopener noreferrer">Google’s privacy policy</a>.
        </li>
        <li>
          <b>Google AdMob</b> shows the ads on the Free plan. To choose, deliver and measure ads and to prevent fraud, Google receives your IP address (which gives an approximate location), device details such as model,
          Android version and language, app identifiers, and which ads you saw or tapped. The app blocks access to your Android advertising ID. We do not send Google your widgets, prompts or chats for ads. See{" "}
          <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer">how Google uses this data</a>.
        </li>
        <li>
          <b>Hosting.</b> The server runs on Vercel and stores data in MongoDB Atlas, both encrypted in transit.
        </li>
        <li><b>GitHub.</b> The app checks GitHub for new releases. GitHub sees a normal web request from your device.</li>
      </ul>
      <p>We do not sell your data. Ad data is collected by Google, as described above, and only on the Free plan. No ads are requested for Pro users.</p>

      <h2>Your choices</h2>
      <ul>
        <li><b>Turn off usage sharing.</b> Settings → Privacy &amp; data → Usage analytics. This stops our anonymous events, Firebase Analytics and Crashlytics. It does not turn off ads.</li>
        <li><b>Ad choices.</b> Where the law requires it, for example in the European Economic Area and the UK, the app asks for your consent before it requests any ads. You can change that choice under Settings → Privacy &amp; data → Ad privacy choices.</li>
        <li><b>Export.</b> Settings → Privacy &amp; data → Export my widgets.</li>
        <li><b>Delete.</b> Settings → Privacy &amp; data → Delete all my data. This removes your device record, usage and event data from our server and clears widgets and chats on the phone. It also cancels an active subscription. Data already held by Google is covered by Google’s privacy policy.</li>
        <li><b>Remove your own API key</b> any time in Settings → Billing &amp; plan.</li>
      </ul>
      <div className="box">Payment records are kept after deletion because we have to keep financial records. They contain no name or contact details, only the payment ID, amount and date.</div>

      <h2>Security</h2>
      <p>
        Traffic is encrypted with HTTPS. Device secrets are stored hashed. Admin access is protected by rate limits and signed sessions. No system is perfectly secure, but we limit what we collect so there is little to lose.
      </p>

      <h2>Children</h2>
      <p>The app is not directed to children under 13, and we do not knowingly collect their data. If you believe a child has used it, contact us and we will delete the record.</p>

      <h2>Open source</h2>
      <p>The app and server code are public at <a href="https://github.com/nitheeshdr/openwidget-ai" rel="noopener noreferrer">github.com/nitheeshdr/openwidget-ai</a>, so you can check what this page describes.</p>

      <h2>Changes</h2>
      <p>If this policy changes in a way that matters, we will update the date above and note it in the app’s release notes.</p>

      <h2>Contact</h2>
      <p>
        Questions or deletion requests: open an issue at{" "}
        <a href="https://github.com/nitheeshdr/openwidget-ai/issues" rel="noopener noreferrer">github.com/nitheeshdr/openwidget-ai/issues</a>. Include your device ID if you have one (the first 8 characters are shown in the app under Settings → About) and we will delete that record.
      </p>
      <p>Setups Works · <a href="https://widget.setups.works">widget.setups.works</a></p>
    </main>
  );
}
