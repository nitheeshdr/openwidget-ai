import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { app, company, developer, siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${app.name}: Widget Maker for Android`, template: `%s | ${app.name}` },
  description: app.description,
  applicationName: app.name,
  keywords: app.keywords,
  authors: [{ name: developer.name, url: developer.url }, { name: company.name, url: company.url }],
  creator: developer.name,
  publisher: company.name,
  category: "technology",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: app.name, locale: "en_IN", url: "/", title: `${app.name}: Build Your Own Widgets`, description: app.description },
  twitter: { card: "summary_large_image", title: `${app.name}: Build Your Own Widgets`, description: app.description, creator: "@nitheeshdr" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  formatDetection: { telephone: false },
  // asks AI companies not to train on the pages or images (not a standard, honoured by some)
  other: { robots: "noai, noimageai" },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
