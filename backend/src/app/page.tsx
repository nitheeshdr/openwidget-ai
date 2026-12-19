import Link from "next/link";
import { Logo } from "./admin/Logo";
import { Icon, Shape } from "./ui";
import { PLANS, TOPUPS, money } from "@/lib/plans";
import "./landing.css";

const Brand = () => (
  <Link href="/" className="l-brand">
    <Logo size={34} />
    <span>
      OpenWidget <b>AI</b>
    </span>
  </Link>
);

export default function Home() {
  return (
    <>
      <nav className="l-nav">
        <div className="l-wrap">
          <Brand />
          <div className="l-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </div>
          <a className="btn fill sm" href="#get">Get the app</a>
        </div>
      </nav>

      <header className="hero">
        <div className="l-wrap">
          <div>
            <span className="eyebrow"><Icon name="flare" size={16} /> Material 3 Expressive · Android</span>
            <h1>
              Build your own <span>widgets.</span>
            </h1>
            <p className="lead">
              Describe a widget in plain words and OpenWidget AI builds it for you: trackers, countdowns, checklists and more. No account, no setup.
            </p>
            <div className="cta" id="get">
              <a className="btn fill" href="#pricing">Start free</a>
              <a className="btn tonal" href="#how">See how it works</a>
            </div>
            <p className="fine">Free forever plan · {PLANS.free.monthlyCredits} AI credits every month · No login</p>
          </div>

          <div className="phone" aria-hidden>
            <div className="screen">
              <h4>My widgets</h4>
              <div className="w a">
                <small>Water today</small>
                <div className="big">1.4 / 2 L</div>
                <div className="bar"><i /></div>
              </div>
              <div className="row2">
                <div className="w b" style={{ borderRadius: 28 }}>
                  <small>Launch in</small>
                  <div className="big" style={{ fontSize: 34 }}>12d</div>
                </div>
                <div className="w c">
                  <small>Today</small>
                  <div className="chk"><u className="on" />Gym</div>
                  <div className="chk"><u className="on" />Read</div>
                  <div className="chk"><u />Plan</div>
                </div>
              </div>
              <div className="promptbar">“a habit tracker for reading 20 pages”</div>
            </div>
          </div>
        </div>
      </header>

      <section className="sec" id="features">
        <div className="l-wrap">
          <h2>Everything you need, nothing you don’t.</h2>
          <p className="sub">A small, fast app that turns ideas into widgets, with the privacy you’d expect.</p>
          <div className="grid3">
        <div className="cardNone"><Shape shape="cookie12" size={64} style={{ marginBottom: 16 }}><Icon name="edit_note" size={28} /></Shape><h3>Prompt to widget</h3><p>Say “a water tracker with a 2L goal” and get a finished widget in seconds. Edit it later by just asking.</p></div>
        <div className="cardNone"><Shape shape="clover4" size={64} style={{ marginBottom: 16 }}><Icon name="widgets" size={28} /></Shape><h3>Real building blocks</h3><p>Clocks, countdowns, checklists, progress bars, counters, quotes and stats, arranged for you in Material 3.</p></div>
        <div className="cardNone"><Shape shape="softBurst" size={64} style={{ marginBottom: 16 }}><Icon name="chat" size={28} /></Shape><h3>A chat sidekick</h3><p>Brainstorm ideas with the built-in assistant, then turn any answer into a widget with one tap.</p></div>
        <div className="cardNone"><Shape shape="cookie4" size={64} style={{ marginBottom: 16 }}><Icon name="shield_lock" size={28} /></Shape><h3>No login, ever</h3><p>Open the app and start. Your widgets live on your device and your identity is a random anonymous ID.</p></div>
        <div className="cardNone"><Shape shape="arch" size={64} style={{ marginBottom: 16 }}><Icon name="key" size={28} /></Shape><h3>Bring your own key</h3><p>Prefer unlimited use? Plug in your own OpenAI, Anthropic or Groq key. It never touches our database.</p></div>
        <div className="cardNone"><Shape shape="bun" size={64} style={{ marginBottom: 16 }}><Icon name="palette" size={28} /></Shape><h3>Material 3 Expressive</h3><p>Built with stock Jetpack Compose components: dynamic color, expressive shapes and smooth motion.</p></div>
          </div>
        </div>
      </section>

      <section className="sec alt" id="how">
        <div className="l-wrap">
          <h2>From idea to home screen in three steps.</h2>
          <p className="sub">No design skills, no code.</p>
          <div className="grid3 steps">
            <div className="card step"><Shape shape="cookie9" size={64} style={{ marginBottom: 16 }}><Icon name="edit_note" size={28} /></Shape><h3>Describe it</h3><p>Type what you want, or tap a template to start from.</p></div>
            <div className="card step"><Shape shape="heart" size={64} style={{ marginBottom: 16 }}><Icon name="bolt" size={28} /></Shape><h3>Preview instantly</h3><p>OpenWidget AI builds a widget and shows it live. Refine it with follow-ups.</p></div>
            <div className="card step"><Shape shape="pill" size={64} style={{ marginBottom: 16 }}><Icon name="widgets" size={28} /></Shape><h3>Add it to your screen</h3><p>Save it to your Widgets screen, check things off and watch it update.</p></div>
          </div>
        </div>
      </section>

      <section className="sec" id="pricing">
        <div className="l-wrap">
          <h2>Simple pricing. Pick how you pay.</h2>
          <p className="sub">Start free, subscribe for more, top up when you need a boost, or bring your own API key and use it unlimited.</p>
          <div className="grid3">
            <div className="card price">
              <h3>{PLANS.free.name}</h3>
              <div className="amt">{money(0)}<small> /month</small></div>
              <ul>
                <li>{PLANS.free.monthlyCredits} AI credits every month</li>
                <li>Up to {PLANS.free.maxWidgets} widgets</li>
                <li>Chat assistant included</li>
              </ul>
            </div>
            <div className="card price hot">
              <span className="tag">MOST POPULAR</span>
              <h3>{PLANS.pro.name}</h3>
              <div className="amt">{money(PLANS.pro.price)}<small> /month</small></div>
              <ul>
                <li>{PLANS.pro.monthlyCredits.toLocaleString()} AI credits every month</li>
                <li>Up to {PLANS.pro.maxWidgets} widgets</li>
                <li>Cancel anytime</li>
              </ul>
            </div>
            <div className="card price">
              <h3>Bring your own key</h3>
              <div className="amt">{money(0)}<small> forever</small></div>
              <ul>
                <li>Unlimited chat and widgets</li>
                <li>Your key stays on your device</li>
                <li>No credits are used</li>
              </ul>
              <div className="byok"><span>OpenAI</span><span>Anthropic</span><span>Groq</span></div>
            </div>
          </div>
          <h3 style={{ margin: "40px 0 0", fontSize: 22 }}>Need more? Top up anytime.</h3>
          <div className="topups">
            {(Object.values(TOPUPS)).map((t) => (
              <div className="topup" key={t.credits}><b>{t.credits.toLocaleString()}</b><span>credits · never expire</span><em>{money(t.price)}</em></div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec alt faq" id="faq">
        <div className="l-wrap" style={{ maxWidth: 780 }}>
          <h2>Questions</h2>
          <p className="sub">Short answers to the common ones.</p>
          <details><summary>Do I need an account?</summary><p>No. The app creates a random anonymous ID on your device. Reinstalling starts fresh, so export your widgets from Settings first if you want to keep them.</p></details>
          <details><summary>How do credits work?</summary><p>A chat message costs 1 credit and generating a widget costs 3. Monthly credits refill every 30 days, and top-up credits never expire.</p></details>
          <details><summary>Is my API key safe?</summary><p>Your key is kept in your device’s secure storage and forwarded with each request to the AI provider. Our server does not store or log it.</p></details>
          <details><summary>Can widgets go on my home screen?</summary><p>Your widgets live on the in-app Widgets screen today. Native Android home-screen widgets are on the roadmap.</p></details>
          <details><summary>Which platforms are supported?</summary><p>Android only, built with stock Material 3 Expressive components.</p></details>
        </div>
      </section>

      <section className="sec">
        <div className="l-wrap">
          <div className="final">
            <h2>Your next widget is one sentence away.</h2>
            <p>Free to start. No account. Built with Material 3 Expressive.</p>
            <a className="btn" href="#pricing">Start building</a>
          </div>
        </div>
      </section>

      <footer className="l-foot">
        <div className="l-wrap">
          <Brand />
          <span>© {new Date().getFullYear()} OpenWidget AI · Build Your Own Widgets</span>
          <span>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <a href="/admin">Admin</a>
          </span>
        </div>
      </footer>
    </>
  );
}
