import { getAllPosts } from "@/lib/posts";
import { getAllNews } from "@/lib/news";
import { SITE, newsImages, storyImages, storyPublishedIso, toIso, xmlEscape, type SchemaImage } from "@/lib/articleMeta";

// RSS 2.0 feed of the newest 50 stories and Wire items. Built once per deploy
// and served from the CDN (content only changes on deploy), never per request.
export const dynamic = "force-static";

const LIMIT = 50;

interface FeedEntry {
  title: string;
  url: string;
  published: string;
  description: string;
  category?: string;
  image?: SchemaImage;
}

export async function GET() {
  const posts = getAllPosts();
  const news = await getAllNews();

  const entries: FeedEntry[] = [
    ...posts.map((p) => ({
      title: p.title,
      url: `${SITE}/stories/${p.slug}`,
      published: storyPublishedIso(p),
      description: p.excerpt,
      category: p.category,
      image: storyImages(p)[0],
    })),
    ...news.map((n) => ({
      title: n.title,
      url: `${SITE}/news/${n.slug}`,
      published: toIso(n.at),
      description: n.plain.slice(0, 300),
      category: "The Wire",
      image: newsImages(n, posts)[0],
    })),
  ]
    .sort((a, b) => (a.published > b.published ? -1 : 1))
    .slice(0, LIMIT);

  const items = entries
    .map((e) => {
      const media = e.image
        ? `\n      <media:content url="${xmlEscape(e.image.url)}" medium="image"${
            e.image.width && e.image.height ? ` width="${e.image.width}" height="${e.image.height}"` : ""
          } />`
        : "";
      return `    <item>
      <title>${xmlEscape(e.title)}</title>
      <link>${xmlEscape(e.url)}</link>
      <guid isPermaLink="true">${xmlEscape(e.url)}</guid>
      <pubDate>${new Date(e.published).toUTCString()}</pubDate>
      <description>${xmlEscape(e.description)}</description>${e.category ? `\n      <category>${xmlEscape(e.category)}</category>` : ""}${media}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>ColorWay Sports</title>
    <link>${SITE}</link>
    <description>Every Jersey. Every Logo. Every Detail. Uniform stories and news from ColorWay Sports.</description>
    <language>en-us</language>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date(entries[0]?.published ?? Date.now()).toUTCString()}</lastBuildDate>
    <image>
      <url>${SITE}/brand/colorway-logo.jpg</url>
      <title>ColorWay Sports</title>
      <link>${SITE}</link>
    </image>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
