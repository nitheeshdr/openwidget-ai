import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "../admin/Logo";
import { JsonLd, entityNodes, pageMetadata, pageNodes, appNodes } from "@/lib/seo";
import { app, company, developer, repoUrl, siteUrl } from "@/lib/site";
import "../landing.css";
import "./about.css";

const title = `About ${app.name}, ${company.name} and ${developer.name}`;
const description = `${app.name} is a free, open-source Android widget maker from ${company.name}, built by ${developer.name}. Learn about the product, the company behind it and its developer.`;

export const metadata: Metadata = pageMetadata({ title, description, path: "/about", keywords: [...app.keywords, company.name, developer.name] });

export default function About() {
  return (
    <>
      <JsonLd
        nodes={[
          ...entityNodes(),
          ...appNodes(),
          ...pageNodes({ type: "AboutPage", name: title, description, path: "/about", crumbs: [["Home", "/"], ["About", "/about"]] }),
        ]}
      />
      <nav className="l-nav">
        <div className="l-wrap">
          <Link href="/" className="l-brand"><Logo size={28} /><span className="wm">{app.name}</span></Link>
          <div className="l-links"><Link href="/">Home</Link><Link href="/#screens">Screenshots</Link><Link href="/#faq">FAQ</Link></div>
          <Link className="btn fill sm" href="/download">Get the app</Link>
        </div>
      </nav>

      <main className="ab">
        <div className="l-wrap">
          <p className="crumbs"><Link href="/">Home</Link> / About</p>
          <h1>About {app.name}</h1>
          <p className="lede">{app.description}</p>

          <section>
            <h2>The product</h2>
            <p>
              {app.name} turns a sentence into a widget. You describe what you want, such as a water tracker with a big plus button or a countdown to a birthday, and the app
              builds it, shows a live preview and lets you refine it with follow-up messages. If you would rather skip the AI, there are 18 free templates for clocks, countdowns,
              checklists and trackers.
            </p>
            <ul className="feat">{app.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <p>
              The app is built with Expo and stock Jetpack Compose components in Material 3 Expressive. A widget is a small JSON spec that the app draws natively, so the AI only
              fills in a spec and never runs code on your phone. The code for the app and the backend is open source under the <a href={app.license}>MIT licence</a> on{" "}
              <a href={repoUrl}>GitHub</a>.
            </p>
            <p className="actions"><Link className="btn fill" href="/download">Download for Android</Link><Link className="btn tonal" href="/privacy">Privacy policy</Link></p>
          </section>

          <section>
            <h2>The company: {company.name}</h2>
            <p>{company.description}</p>
            <p>
              {company.name} was founded on 20 June 2020 in {company.region}, India, by {developer.name}. {app.name} is one of its own products, built in the open
              alongside client work. More about the company, its services and its other products is at <a href={company.url}>setups.works</a>.
            </p>
            <p><a className="btn tonal" href={company.url}>Visit {company.name}</a> <a className="btn tonal" href={`mailto:${company.email}`}>{company.email}</a></p>
          </section>

          <section>
            <h2>The developer: {developer.name}</h2>
            <div className="dev">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/founder-portrait.jpg" width={212} height={256} alt={`${developer.name}, developer of ${app.name} and founder of ${company.name}`} />
              <div>
                <p className="role">{developer.jobTitle.join(" · ")}</p>
                <p>{developer.bio}</p>
                <p>{developer.summary}</p>
                <p className="meta">Based in {developer.location}. Studied {developer.education.degree} at {developer.education.name}, {developer.education.period}.</p>
                <p className="tags">{developer.stack.map((s) => <span key={s}>{s}</span>)}</p>
                <p className="links">
                  {developer.links.map(([label, url]) => <a key={label} href={url} rel="me noopener">{label}</a>)}
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2>Talk to us</h2>
            <p>
              Found a bug or have an idea? Open an issue on <a href={`${repoUrl}/issues`}>GitHub</a> or write to <a href={`mailto:${company.email}`}>{company.email}</a>.
              The site lives at <a href={siteUrl}>widget.setups.works</a>.
            </p>
          </section>
        </div>
      </main>

      <footer className="l-foot">
        <div className="l-wrap">
          <span>© {new Date().getFullYear()} {app.name} · A product of <a href={company.url} style={{ marginLeft: 0 }}>{company.name}</a></span>
          <span><Link href="/">Home</Link><Link href="/privacy">Privacy</Link><a href={repoUrl}>GitHub</a></span>
        </div>
      </footer>
    </>
  );
}
