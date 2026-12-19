// Page tags and schema.org data in one place, so every page says the same things about the product, its maker and its developer.
import type { Metadata } from "next";
import { app, company, developer, faqs as faqList, repoUrl, siteUrl } from "./site";

type Node = Record<string, unknown>;

export const ids = {
  site: `${siteUrl}/#website`,
  app: `${siteUrl}/#app`,
  code: `${siteUrl}/#source`,
  org: company.id,
  developer: developer.id,
};

const screens = ["build", "widgets", "templates", "chat", "settings"].map((n) => ({
  "@type": "ImageObject", url: `${siteUrl}/screens/${n}.jpg`, width: 560, height: 1213,
}));

/** All of a page's schema as one linked graph. */
export function JsonLd({ nodes }: { nodes: Node[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

/** Title, description, canonical address and share tags for one page. */
export function pageMetadata({ title, description, path, keywords }: { title: string; description: string; path: string; keywords?: string[] }): Metadata {
  const images = [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${app.name}: ${app.tagline}` }];
  return {
    title: { absolute: title },
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: app.name, locale: "en_IN", title, description, url: path, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** The maker and the developer, using the same IDs as setups.works so both sites describe one company and one person. */
export const entityNodes = (): Node[] => [
  {
    "@type": "Organization", "@id": ids.org, name: company.name, alternateName: company.alternateName, url: company.url,
    description: company.description, disambiguatingDescription: company.summary, foundingDate: company.foundingDate,
    email: company.email, areaServed: ["India", "Worldwide"],
    address: { "@type": "PostalAddress", addressRegion: company.region, addressCountry: company.country },
    logo: { "@type": "ImageObject", url: `${company.url}/icon-512.png`, width: 512, height: 512 },
    founder: { "@id": ids.developer }, sameAs: company.sameAs,
    identifier: { "@type": "PropertyValue", propertyID: "Wikidata", value: company.wikidataId, url: `https://www.wikidata.org/wiki/${company.wikidataId}` },
  },
  {
    "@type": "Person", "@id": ids.developer, name: developer.name, alternateName: developer.alternateName,
    givenName: developer.givenName, familyName: developer.familyName, jobTitle: developer.jobTitle, description: developer.bio,
    url: developer.profileUrl, mainEntityOfPage: developer.url, image: { "@type": "ImageObject", url: developer.portrait, width: 530, height: 640, caption: `${developer.name}, founder of ${company.name}` },
    worksFor: { "@id": ids.org }, knowsAbout: developer.knowsAbout,
    homeLocation: { "@type": "Place", name: developer.location },
    alumniOf: { "@type": "CollegeOrUniversity", name: developer.education.name, sameAs: developer.education.sameAs },
    identifier: { "@type": "PropertyValue", propertyID: "Wikidata", value: developer.wikidataId, url: `https://www.wikidata.org/wiki/${developer.wikidataId}` },
    sameAs: developer.links.map(([, url]) => url),
  },
  { "@type": "WebSite", "@id": ids.site, name: app.name, alternateName: app.alternateName, url: siteUrl, description: app.description, inLanguage: "en", publisher: { "@id": ids.org }, creator: { "@id": ids.developer } },
];

/** The app, with its open-source code as a second entry. No self-given ratings. */
export const appNodes = (version?: string): Node[] => [
  {
    "@type": "MobileApplication", "@id": ids.app, name: app.name, alternateName: app.alternateName, url: siteUrl,
    description: app.description, applicationCategory: "LifestyleApplication", applicationSubCategory: "Widget maker", operatingSystem: "Android",
    ...(version ? { softwareVersion: version } : {}), downloadUrl: `${siteUrl}/download`, installUrl: `${siteUrl}/download`,
    fileFormat: "application/vnd.android.package-archive", inLanguage: "en", isAccessibleForFree: true, keywords: app.keywords.join(", "),
    image: `${siteUrl}/icon.png`, screenshot: screens, featureList: app.features, license: app.license, isBasedOn: { "@id": ids.code },
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR", availability: "https://schema.org/InStock", url: `${siteUrl}/download` },
    author: { "@id": ids.developer }, creator: { "@id": ids.developer }, publisher: { "@id": ids.org }, provider: { "@id": ids.org }, sameAs: [repoUrl],
  },
  {
    "@type": "SoftwareSourceCode", "@id": ids.code, name: `${app.name} source code`, codeRepository: repoUrl, license: app.license,
    programmingLanguage: ["TypeScript"], runtimePlatform: "Android", author: { "@id": ids.developer }, maintainer: { "@id": ids.developer }, publisher: { "@id": ids.org },
  },
];

export const pageNodes = ({ type = "WebPage", name, description, path, crumbs }: { type?: string; name: string; description: string; path: string; crumbs: [string, string][] }): Node[] => {
  const url = `${siteUrl}${path}`;
  return [
    {
      "@type": type, "@id": `${url}#webpage`, url, name, description, inLanguage: "en", isPartOf: { "@id": ids.site }, about: { "@id": ids.app },
      publisher: { "@id": ids.org }, primaryImageOfPage: { "@type": "ImageObject", url: `${siteUrl}/opengraph-image`, width: 1200, height: 630 },
      ...(crumbs.length > 1 ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
    },
    ...(crumbs.length > 1
      ? [{ "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`, itemListElement: crumbs.map(([label, p], i) => ({ "@type": "ListItem", position: i + 1, name: label, item: `${siteUrl}${p}` })) }]
      : []),
  ];
};

export const faqNode = (): Node => ({
  "@type": "FAQPage", "@id": `${siteUrl}/#faq`,
  mainEntity: faqList.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
});
