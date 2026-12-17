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
      disallow: [
        "/api/",
        "/_next/",
        "/_next/static/",
        "/*?dpl=",
      ],
    },
    sitemap: [
      "https://www.colorwaysports.com/sitemap.xml",
      "https://www.colorwaysports.com/news-sitemap.xml",
    ],
  };
}
