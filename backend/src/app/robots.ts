import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Search engines may index the site. AI training and answer-engine crawlers are told to stay out.
// robots.txt is a request that well-behaved crawlers honour, not an access control.
const aiCrawlers = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-Web", "anthropic-ai", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "Google-CloudVertexBot", "Applebot-Extended", "CCBot", "Bytespider",
  "Amazonbot", "meta-externalagent", "FacebookBot", "cohere-ai", "cohere-training-data-crawler", "DuckAssistBot", "MistralAI-User",
  "Diffbot", "ImagesiftBot", "Omgilibot", "PetalBot", "YouBot", "Timpibot", "AI2Bot", "Ai2Bot-Dolma", "img2dataset",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/billing/"] },
      ...aiCrawlers.map((userAgent) => ({ userAgent, disallow: "/" })),
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
