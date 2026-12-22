/**
 * Shared Article metadata for stories and Wire items: dates, the image list,
 * author and publisher. Used by the Article/NewsArticle JSON-LD on both page
 * types, the RSS feed (/feed.xml) and the Google News sitemap
 * (/news-sitemap.xml), so all three always agree.
 *
 * Images: Google Discover wants a large image (at least 1200px wide) in the
 * structured data. Only images the site already serves are used: a story's
 * photo cover, else its generated share card (/stories/<slug>/og-card,
 * 1200x630, the same image its og:image uses). Widths come from the build-time
 * list in content/data/image-dims.json (scripts/gen-image-dims.mjs), because
 * ISR re-renders run without public/.
 */
import imageDims from "@/content/data/image-dims.json";
import type { PostMeta } from "@/lib/posts";
import type { NewsMeta } from "@/lib/news";
import { authorSchema } from "@/lib/authors";
import type { Author } from "@/lib/authors";

export const SITE = "https://www.colorwaysports.com";
export const MIN_LARGE_WIDTH = 1200;

/**
 * The site's default share image (app/opengraph-image.tsx). A page that sets its
 * own `openGraph` replaces the root layout's, which drops this image, so those
 * pages name it again in openGraph.images and twitter.images.
 */
export const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "ColorWay Sports" };

const IMAGE_DIMS = imageDims as unknown as Record<string, [number, number]>;

export interface SchemaImage {
  url: string;
  width?: number;
  height?: number;
}

/** "2026-12-05" or a full timestamp -> ISO string (date-only = noon UTC, as the story page always used). */
export function toIso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(value.includes("T") ? value : `${value}T12:00:00Z`).toISOString();
}

export function storyPublishedIso(post: Pick<PostMeta, "date">): string {
  return toIso(post.date);
}

export function storyModifiedIso(post: Pick<PostMeta, "date" | "updatedDate">): string {
  return toIso(post.updatedDate || post.date);
}

const RASTER = /\.(jpe?g|png|webp)$/i;

function localImage(src?: string): SchemaImage | null {
  if (!src || !src.startsWith("/") || !RASTER.test(src)) return null;
  const dims = IMAGE_DIMS[src];
  return { url: `${SITE}${src}`, ...(dims ? { width: dims[0], height: dims[1] } : {}) };
}

const isLarge = (img: SchemaImage | null) => !!img && (img.width ?? 0) >= MIN_LARGE_WIDTH;

/** The generated share card every story already has (app/stories/[slug]/og-card). */
function storyCard(slug: string): SchemaImage {
  return { url: `${SITE}/stories/${slug}/og-card`, width: 1200, height: 630 };
}

/**
 * Images for a story, best first. A photo cover 1200px or wider stands alone;
 * a smaller (or unmeasured) cover is followed by the 1200px share card so the
 * list always holds one large image; no photo cover means the share card.
 */
export function storyImages(post: Pick<PostMeta, "slug" | "coverImage">): SchemaImage[] {
  const cover = localImage(post.coverImage);
  if (cover && isLarge(cover)) return [cover];
  return cover ? [cover, storyCard(post.slug)] : [storyCard(post.slug)];
}

/**
 * Images for a Wire item, best first: its own image when 1200px or wider, else
 * the images of the story it links to (the photo the /news feed already shows
 * for it), else its own smaller image, else the site's default share image
 * (app/opengraph-image.tsx, 1200x630, which is the item page's og:image).
 */
export function newsImages(item: Pick<NewsMeta, "image" | "link">, posts: PostMeta[]): SchemaImage[] {
  const own = localImage(item.image);
  if (own && isLarge(own)) return [own];
  const m = item.link?.match(/^\/stories\/([^/?#]+)/);
  const post = m ? posts.find((p) => p.slug === m[1]) : undefined;
  const fromStory = post ? storyImages(post) : [];
  const out = [...(own ? [own] : []), ...fromStory];
  if (!out.some(isLarge)) out.push({ url: `${SITE}/opengraph-image`, width: 1200, height: 630 });
  return out;
}

export function imageObjects(images: SchemaImage[]): Record<string, unknown>[] {
  return images.map((img) => ({
    "@type": "ImageObject",
    url: img.url,
    ...(img.width && img.height ? { width: img.width, height: img.height } : {}),
  }));
}

export const PUBLISHER_SCHEMA: Record<string, unknown> = {
  "@type": "Organization",
  name: "ColorWay Sports",
  url: SITE,
  sameAs: ["https://x.com/ColorWaySports"],
  logo: {
    "@type": "ImageObject",
    url: `${SITE}/brand/colorway-logo.jpg`,
    width: 750,
    height: 178,
  },
};

/**
 * Article author. A story with a byline keeps the same author data the site has
 * always published (a named Person or the staff desk, from lib/authors). Wire
 * items have no byline, so they are credited to the publication.
 */
export function articleAuthorSchema(author?: Author): Record<string, unknown> {
  if (author) return authorSchema(author);
  return {
    "@type": "Organization",
    name: "ColorWay Sports",
    url: `${SITE}/about`,
  };
}

export function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    // Characters XML 1.0 does not allow at all.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}
