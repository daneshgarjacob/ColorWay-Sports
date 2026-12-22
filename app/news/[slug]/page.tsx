import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { Fragment } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllNewsMeta, getNewsBySlug, getAllNews, dayLabel } from "@/lib/news";
import WireItem from "@/components/WireItem";
import MvSlot from "@/components/MvSlot";
import TwitterEmbed from "@/components/TwitterEmbed";
import { getAllPosts } from "@/lib/posts";
import { SITE, SHARE_IMAGE, PUBLISHER_SCHEMA, articleAuthorSchema, imageObjects, newsImages, toIso } from "@/lib/articleMeta";

// Every wire item gets its own URL so it can be shared, linked and indexed. The
// feed is the front door; this is the permanent address.
export async function generateStaticParams() {
  return getAllNewsMeta().map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getNewsBySlug(slug);
  if (!item) return { title: "Not found" };
  const description = item.plain.slice(0, 180);
  // The item's own picture, else the site default (see SHARE_IMAGE).
  const images = [item.image || SHARE_IMAGE];
  return {
    title: item.title,
    description,
    alternates: { canonical: `/news/${slug}` },
    openGraph: {
      title: item.title,
      description,
      url: `/news/${slug}`,
      type: "article",
      publishedTime: item.at,
      images,
    },
    twitter: { card: "summary_large_image", title: item.title, description, images },
  };
}

export default async function WirePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getNewsBySlug(slug);
  if (!item) notFound();

  const all = await getAllNews();
  const more = all.filter((n) => n.slug !== slug).slice(0, 4);
  // A very short item with nothing under it is not enough page for an ad.
  const showAds = more.length > 0 || item.plain.length >= 400;

  // NewsArticle structured data (Discover / Top Stories). The image list comes
  // from lib/articleMeta.ts: the item's own image, else its linked story's.
  const published = toIso(item.at);
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    description: item.plain.slice(0, 180),
    datePublished: published,
    dateModified: published,
    author: articleAuthorSchema(),
    publisher: PUBLISHER_SCHEMA,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE}/news/${slug}` },
    image: imageObjects(newsImages(item, getAllPosts())),
  };

  return (
    <>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <main className="pb-20">
        {/* widgets.js is loaded globally; this re-runs it so wire embeds render */}
        <TwitterEmbed />
        <div className="max-w-[760px] mx-auto px-5">
          <nav className="pt-8 pb-4">
            <Link
              prefetch={false}
              href="/news"
              className="font-display text-[11px] font-extrabold tracking-[0.18em] uppercase text-orange no-underline"
            >
              &larr; The Wire
            </Link>
            <span className="font-display text-[11px] font-extrabold tracking-[0.18em] uppercase text-steel ml-3">
              {dayLabel(item.at)}
            </span>
          </nav>

          <WireItem item={item} headingLevel="h1" variant="full" />

          {/* In-content ad spots (MvSlot): this page has no article.prose or
              #news-feed, so Mediavine's content unit had nowhere to go. One after
              the item, one halfway down the list. The first one's margin
              collapses into the section's, so an unfilled spot adds no gap. */}
          {showAds && <MvSlot className="my-8" />}

          {more.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display text-[12px] font-extrabold tracking-[0.18em] uppercase text-steel m-0 mb-1 pb-3 border-b-2 border-black">
                More from the wire
              </h2>
              {more.map((n, i) => (
                <Fragment key={n.slug}>
                  <WireItem item={n} />
                  {i === 1 && more.length > 2 && <MvSlot />}
                </Fragment>
              ))}
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
