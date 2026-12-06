import { getAllPosts } from "@/lib/posts";
import { getAllNewsMeta } from "@/lib/news";
import { SITE, storyPublishedIso, toIso, xmlEscape } from "@/lib/articleMeta";

// Google News sitemap (https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap):
// stories and Wire items published in the last two days, at most 1,000.
// Built once per deploy and served from the CDN, like /sitemap.xml. The site
// deploys several times a day, so the two-day window stays current; between
// deploys an item older than two days may linger a few hours, which Google
// simply ignores.
export const dynamic = "force-static";

const WINDOW_MS = 2 * 24 * 60 * 60 * 1000;
const MAX = 1000;

export function GET() {
  const cutoff = Date.now() - WINDOW_MS;
  const now = Date.now();

  const entries = [
    ...getAllPosts().map((p) => ({ url: `${SITE}/stories/${p.slug}`, title: p.title, published: storyPublishedIso(p) })),
    ...getAllNewsMeta().map((n) => ({ url: `${SITE}/news/${n.slug}`, title: n.title, published: toIso(n.at) })),
  ]
    .filter((e) => {
      const t = new Date(e.published).getTime();
      return t >= cutoff && t <= now + 24 * 60 * 60 * 1000;
    })
    .sort((a, b) => (a.published > b.published ? -1 : 1))
    .slice(0, MAX);

  const urls = entries
    .map(
      (e) => `  <url>
    <loc>${xmlEscape(e.url)}</loc>
    <news:news>
      <news:publication>
        <news:name>ColorWay Sports</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${e.published}</news:publication_date>
      <news:title>${xmlEscape(e.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
