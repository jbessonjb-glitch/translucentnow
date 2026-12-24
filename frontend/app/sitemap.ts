import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://translucentnow.com";
  const slugs = [
    "denver-vs-national",
    "new-york-vs-new-jersey",
    "miami-vs-atlanta",
    "san-francisco-vs-national",
    "chicago-vs-national",
    "dallas-vs-national",
    "seattle-vs-national",
  ];
  return [
    { url: base, lastModified: new Date(), changeFrequency: "hourly", priority: 1.0 },
    { url: `${base}/fallacy-explorer`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    ...slugs.map((slug) => ({
      url: `${base}/metro/${slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
  ];
}
