// Facts about the product, its maker and its developer, used by the page text and the structured data.
// Company facts come from the Setups Works site (setups.works) and the developer's from his portfolio (nitheeshdr.in),
// so the same entities are described the same way everywhere.

export const siteUrl = "https://widget.setups.works";
export const parentUrl = "https://setups.works";
export const repoUrl = "https://github.com/nitheeshdr/openwidget-ai";

/** The Play listing. The referrer shows up in Play Console and Firebase, so installs from this site can be counted. */
export const playUrl = `https://play.google.com/store/apps/details?id=com.setupsworks.openwidget&referrer=${encodeURIComponent("utm_source=website&utm_medium=referral")}`;

export const app = {
  name: "OpenWidget AI",
  alternateName: "OpenWidget AI: Widget Maker",
  tagline: "Build your own widgets",
  description:
    "OpenWidget AI is a free, open-source Android widget maker. Describe a widget in plain words and the AI builds it: clocks, countdowns, to-do lists, trackers and more. No account needed.",
  short: "Make custom home screen widgets with AI. Describe it, preview it, add it. No account needed.",
  packageId: "com.setupsworks.openwidget",
  license: "https://opensource.org/licenses/MIT",
  keywords: [
    "widget maker", "custom widgets", "AI widget maker", "Android widgets", "home screen widgets",
    "widget builder", "countdown widget", "to-do widget", "clock widget", "habit tracker widget",
    "water tracker widget", "Material 3 widgets", "open source Android app",
  ],
  features: [
    "Describe a widget in plain words and the AI builds it",
    "Live preview and follow-up edits",
    "18 free widget templates",
    "AI chat for widget ideas",
    "History for chats and builds, with delete",
    "No account or sign-up",
    "Open source under the MIT licence",
  ],
};

export const company = {
  name: "Setups Works",
  alternateName: ["SetupsWorks", "setups.works"],
  url: parentUrl,
  foundingDate: "2020-06-20",
  email: "info@setups.works",
  description:
    "Setups Works is a product and service company from India. We build our own software and design, build and ship web, mobile, AI, CRM and SaaS projects for businesses.",
  summary: "Indian product and software services company in Gummidipoondi, Tamil Nadu, founded in 2020 by Nitheesh Rajendran.",
  region: "Tamil Nadu",
  country: "IN",
  wikidataId: "Q140500419",
  sameAs: [
    "https://x.com/setupsworks",
    "https://linkedin.com/company/setups-works",
    "https://instagram.com/setups.works",
    "https://github.com/Setups-Works",
    "https://play.google.com/store/apps/dev?id=5478157836712207943",
    "https://www.wikidata.org/wiki/Q140500419",
    "https://www.crunchbase.com/organization/setups-works",
  ],
  // the same entity IDs the company site uses, so search engines merge both sites into one Setups Works
  id: `${parentUrl}/#organization`,
};

export const developer = {
  name: "Nitheesh Rajendran",
  alternateName: ["Nitheesh D R", "Nitheesh DR", "Nitheeshdr"],
  givenName: "Nitheesh",
  familyName: "Rajendran",
  jobTitle: ["Founder & CEO of Setups Works", "Full Stack Developer", "AI Product Engineer"],
  url: "https://nitheeshdr.in",
  profileUrl: `${parentUrl}/about/nitheesh-rajendran`,
  location: "Chennai, Tamil Nadu, India",
  bio: "Founder and CEO of Setups Works, a product and software studio in Tamil Nadu. Nitheesh designs and ships full-stack products end to end, from architecture and AI integration to deployment and production support, across web, mobile and developer tools.",
  summary:
    "Full Stack Developer and Product Engineer who designs and ships AI-powered SaaS platforms, business intelligence systems and scalable web and mobile apps with React, Next.js, TypeScript and Node.js.",
  knowsAbout: ["Web development", "Mobile app development", "Artificial intelligence", "Software products", "Next.js", "React Native", "TypeScript"],
  stack: ["TypeScript", "Next.js", "React Native", "Expo", "Node.js", "MongoDB", "Flutter", "Tailwind CSS"],
  education: {
    name: "Vels Institute of Science, Technology & Advanced Studies",
    degree: "B.Tech, Computer Science and Engineering (AI & ML)",
    period: "2022 to 2026",
    sameAs: ["https://www.wikidata.org/wiki/Q7919327"],
  },
  wikidataId: "Q140500455",
  portrait: `${siteUrl}/founder-portrait.jpg`,
  links: [
    ["Portfolio", "https://nitheeshdr.in"],
    ["GitHub", "https://github.com/nitheeshdr"],
    ["LinkedIn", "https://www.linkedin.com/in/nitheeshdr/"],
    ["X", "https://x.com/nitheeshdr"],
    ["YouTube", "https://www.youtube.com/@nitheeshrajendran"],
    ["Instagram", "https://www.instagram.com/nitheesh.rajendran/"],
    ["Dribbble", "https://dribbble.com/nitheeshdr"],
    ["IMDb", "https://www.imdb.com/name/nm16304237/"],
    ["Crunchbase", "https://www.crunchbase.com/person/nitheesh-rajendran"],
    ["Wikidata", "https://www.wikidata.org/wiki/Q140500455"],
  ] as [string, string][],
  id: `${parentUrl}/#founder`,
};

/** Shown on the page and sent as FAQPage schema, so the two always agree. */
export const faqs: [question: string, answer: string][] = [
  ["What is OpenWidget AI?", "OpenWidget AI is a free Android app that turns a sentence into a widget. Describe what you want, preview it, change it with a follow-up message, then add it to your widgets."],
  ["Is OpenWidget AI free and open source?", "Yes. The app is free to download and the code for both the app and the backend is open source under the MIT licence on GitHub."],
  ["Do I need an account?", "No. The app creates a random anonymous ID on your device. Reinstalling starts fresh, so export your widgets from Settings first if you want to keep them."],
  ["Who makes OpenWidget AI?", "OpenWidget AI is a product of Setups Works, a product and software company founded in 2020 by Nitheesh Rajendran, who is also its lead developer."],
  ["Is my API key safe?", "Your key is kept in your device's secure storage and forwarded with each request to the AI provider. Our server does not store or log it."],
  ["Which platforms are supported?", "Android only, built with stock Material 3 Expressive components."],
  ["Where does my data go?", "Widgets and chats stay on your device. AI requests go through our backend to a hosted model. Anonymous usage statistics are optional, and you can delete your data from Settings."],
];
