import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const shots = ["build", "widgets", "templates", "chat", "settings"].map((n) => `${siteUrl}/screens/${n}.jpg`);
  return [
    { url: siteUrl, changeFrequency: "weekly", priority: 1, images: shots },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.8, images: [`${siteUrl}/founder-portrait.jpg`] },
    { url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
