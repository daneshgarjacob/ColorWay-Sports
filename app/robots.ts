import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // The share-image routes must stay crawlable: X (Twitterbot) and
      // Facebook (facebookexternalhit) read robots.txt before fetching the
      // og:image / twitter:image, and a Disallow here meant link previews
      // showed no picture. Listed explicitly so a broader rule never hides them.
      allow: [
        "/",
        "/opengraph-image",
        "/*/opengraph-image",
        "/twitter-image",
        "/*/twitter-image",
      ],
      // /_next/ (the site's CSS and JavaScript) must stay crawlable so Google
      // can render pages the way readers see them. It was blocked from May to
      // Dec 2026, which left Google listing thousands of those files as
      // "indexed, though blocked by robots.txt". Do not block it again.
      disallow: ["/api/"],
    },
    sitemap: [
      "https://www.colorwaysports.com/sitemap.xml",
      "https://www.colorwaysports.com/news-sitemap.xml",
    ],
  };
}
