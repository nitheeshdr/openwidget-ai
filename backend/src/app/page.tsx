import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "./admin/Logo";
import { Icon } from "./ui";
import { PhoneShot } from "./PhoneShot";
import { latestRelease } from "@/lib/release";
import { JsonLd, appNodes, entityNodes, faqNode, pageMetadata, pageNodes } from "@/lib/seo";
import { app, company, developer, faqs, repoUrl } from "@/lib/site";
import "./landing.css";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: `${app.name}: Widget Maker for Android | Build Custom Home Screen Widgets`,
  description: app.description,
  path: "/",
  keywords: app.keywords,
});

const SHOTS = [
  { id: "build", title: "Describe it", text: "Type what you want. The AI builds a live widget you can tweak with a follow-up.", alt: "Build screen with a water tracker widget preview" },
  { id: "widgets", title: "Your widgets", text: "Pin the ones you use most, switch between list and grid, and tick things off.", alt: "My widgets screen with colourful widgets" },
  { id: "templates", title: "18 free templates", text: "Clocks, countdowns, trackers and lists. Pick one, tweak it and add it, no AI needed.", alt: "Templates screen with categories and search" },
  { id: "chat", title: "Chat for ideas", text: "Ask the assistant for ideas, then turn any answer into a widget.", alt: "Chat screen with the assistant" },
  { id: "settings", title: "In your control", text: "Change the look, find the source on GitHub and manage your data.", alt: "Settings screen with appearance, source code and privacy" },
];


const Brand = () => (
  <Link href="/" className="l-brand">
    <Logo size={28} />
    <span className="wm">OpenWidget AI</span>
  </Link>
);

export default async function Home() {
  const rel = await latestRelease();
  return (
    <>
      <JsonLd
        nodes={[
          ...entityNodes(),
          ...appNodes(rel?.version),
          ...pageNodes({ name: `${app.name}: Widget Maker for Android`, description: app.description, path: "/", crumbs: [["Home", "/"]] }),
          faqNode(),
        ]}
      />
      <nav className="l-nav">
        <div className="l-wrap">
          <Brand />
          <div className="l-links">
            <a href="#screens">Screenshots</a>
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
            <Link href="/about">About</Link>
          </div>
          <a className="btn fill sm" href={rel?.apk ? "/download" : "#get"}>Get the app</a>
        </div>
      </nav>

      <header className="hero">
        <div className="l-wrap">
          <div>
            <span className="eyebrow">Android · open source</span>
            <h1>
              Build your own <span>widgets.</span>
            </h1>
            <p className="lead">
              Describe a widget in plain words and OpenWidget AI builds it for you: trackers, countdowns, checklists and more. No account, no setup.
            </p>
            <div className="cta" id="get">
              {rel?.apk ? (
                <a className="btn fill" href="/download">Download for Android · v{rel.version}</a>
              ) : (
                <a className="btn fill" href="https://github.com/nitheeshdr/openwidget-ai">View on GitHub</a>
              )}
              <a className="btn tonal" href="#how">See how it works</a>
            </div>
            <p className="fine">Free templates · No account · No login</p>
          </div>

          <div className="heroPhone">
            <PhoneShot id="hero" src="/screens/build.jpg" alt="OpenWidget AI building a water tracker widget from a sentence" />
          </div>
        </div>
      </header>

      <section className="sec alt" id="screens">
        <div className="l-wrap">
          <h2>See it on your phone.</h2>
          <p className="sub">A quick tour of the app: build with AI, manage your widgets, start from a template and chat for ideas.</p>
          <div className="shots">
            {SHOTS.map((s) => (
              <figure key={s.id} className="shot">
                <PhoneShot id={s.id} src={`/screens/${s.id}.jpg`} alt={s.alt} />
                <figcaption>
                  <b>{s.title}</b>
                  <span>{s.text}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" id="features">
        <div className="l-wrap">
          <h2>Everything you need, nothing you don’t.</h2>
          <p className="sub">A small, fast app that turns ideas into widgets, with the privacy you’d expect.</p>
          <div className="grid3">
        <div className="cardNone"><span className="tile"><Icon name="edit_note" size={ 20} /></span><h3>Prompt to widget</h3><p>Say “a water tracker with a 2L goal” and get a finished widget in seconds. Edit it later by just asking.</p></div>
        <div className="cardNone"><span className="tile"><Icon name="widgets" size={ 20} /></span><h3>Real building blocks</h3><p>Clocks, countdowns, checklists, progress bars, counters, quotes and stats, arranged for you in Material 3.</p></div>
        <div className="cardNone"><span className="tile"><Icon name="chat" size={ 20} /></span><h3>A chat sidekick</h3><p>Brainstorm with the built-in assistant, then turn any answer into a widget.</p></div>
        <div className="cardNone"><span className="tile"><Icon name="shield_lock" size={ 20} /></span><h3>No login, ever</h3><p>Open the app and start. Your widgets live on your device and your identity is a random anonymous ID.</p></div>
        <div className="cardNone"><span className="tile"><Icon name="key" size={ 20} /></span><h3>Bring your own key</h3><p>Prefer unlimited use? Plug in your own OpenAI, Anthropic or Groq key. It never touches our database.</p></div>
        <div className="cardNone"><span className="tile"><Icon name="palette" size={ 20} /></span><h3>Material 3 Expressive</h3><p>Built with stock Jetpack Compose components: dynamic color, expressive shapes and smooth motion.</p></div>
          </div>
        </div>
      </section>

      <section className="sec alt" id="how">
        <div className="l-wrap">
          <h2>From idea to home screen in three steps.</h2>
          <p className="sub">No design skills, no code.</p>
          <div className="grid3 steps">
            <div className="card step"><span className="tile"><Icon name="edit_note" size={ 20} /></span><h3>Describe it</h3><p>Type what you want, or tap a template to start from.</p></div>
            <div className="card step"><span className="tile"><Icon name="bolt" size={ 20} /></span><h3>Preview instantly</h3><p>OpenWidget AI builds a widget and shows it live. Refine it with follow-ups.</p></div>
            <div className="card step"><span className="tile"><Icon name="widgets" size={ 20} /></span><h3>Add it to your screen</h3><p>Save it to your Widgets screen, check things off and watch it update.</p></div>
          </div>
        </div>
      </section>

      <section className="sec alt faq" id="faq">
        <div className="l-wrap" style={{ maxWidth: 780 }}>
          <h2>Questions</h2>
          <p className="sub">Short answers to the common ones.</p>
          {faqs.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className="sec" id="about">
        <div className="l-wrap">
          <div className="byline">
            <div>
              <span className="eyebrow">About</span>
              <h2>A product of {company.name}.</h2>
              <p className="sub">
                OpenWidget AI is made by <a href={company.url}>{company.name}</a>, a product and software company from India, and led by developer{" "}
                <Link href="/about">{developer.name}</Link>. The code is open source under the MIT licence.
              </p>
              <div className="cta">
                <Link className="btn tonal" href="/about">About the product and the team</Link>
                <a className="btn tonal" href={repoUrl}>View source</a>
              </div>
            </div>
            <Link href="/about" className="devcard">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/founder-portrait.jpg" width={88} height={106} alt={`${developer.name}, developer of ${app.name}`} />
              <span><b>{developer.name}</b><small>Developer · Founder & CEO, {company.name}</small></span>
            </Link>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="l-wrap">
          <div className="final">
            <h2>Your next widget is one sentence away.</h2>
            <p>No account. Built with Material 3 Expressive.</p>
            <a className="btn" href={rel?.apk ? "/download" : "#screens"}>{rel?.apk ? "Download for Android" : "See the app"}</a>
          </div>
        </div>
      </section>

      <footer className="l-foot">
        <div className="l-wrap">
          <Brand />
          <span>© {new Date().getFullYear()} OpenWidget AI · A product of <a href={company.url} style={{ marginLeft: 0 }}>{company.name}</a></span>
          <span>
            <a href="#faq">FAQ</a>
            <Link href="/about">About</Link>
            <a href={repoUrl}>GitHub</a>
            <Link href="/privacy">Privacy</Link>
          </span>
        </div>
      </footer>
    </>
  );
}
