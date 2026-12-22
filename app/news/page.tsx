import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/articleMeta";
import { getAllNews, groupByDay, newsThumb, recentNews, stamp, uniquePhotos } from "@/lib/news";
import { getAllPosts, getAllPostsByDate } from "@/lib/posts";
import StoryCard from "@/components/StoryCard";
import WireItem from "@/components/WireItem";
import InlineNewsletter from "@/components/InlineNewsletter";
import TwitterEmbed from "@/components/TwitterEmbed";
import BrowsePicker from "@/components/browse/BrowsePicker";

export const metadata: Metadata = {
  title: "The Wire: Uniform News as It Happens",
  description:
    "Uniform news the day it breaks. Reveals, weekly combinations, throwbacks and the things that go wrong on the field, across the NFL, MLB, college football, the NBA and the NHL.",
  alternates: { canonical: "/news" },
  openGraph: {
    title: "The Wire: Uniform News as It Happens",
    description:
      "Uniform news the day it breaks, from the teams themselves. Reveals, weekly combinations, throwbacks and on-field mishaps.",
    url: "/news",
    type: "website",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Wire: Uniform News as It Happens",
    description:
      "Uniform news the day it breaks, from the teams themselves. Reveals, weekly combinations, throwbacks and on-field mishaps.",
    images: [SHARE_IMAGE],
  },
};

// The feed is rebuilt on deploy like everything else, but an hour of staleness on
// a page whose whole promise is "what just happened" is worth avoiding.
export const revalidate = 900;

export default async function NewsFeed() {
  const items = uniquePhotos(recentNews(await getAllNews()).map((n) => ({ ...n, thumb: newsThumb(n) })), true);
  const days = groupByDay(items);
  const newest = items[0];
  const updated = newest ? stamp(newest.at) : null;

  // The rail exists to push wire readers into the pages that actually earn.
  const mostRead = getAllPosts()
    .filter((p) => p.topViewsRank)
    .sort((a, b) => (a.topViewsRank ?? 99) - (b.topViewsRank ?? 99))
    .slice(0, 5);

  // Jake 11/4: this page is "Latest" in the nav, the newest stories first, then the wire.
  const latest = getAllPostsByDate().filter((p) => p.coverImage || p.cardStyle).slice(0, 6);

  return (
    <>
      <Header />
      <main className="pb-20">
        {/* widgets.js is loaded globally; this re-runs it so wire embeds render */}
        <TwitterEmbed />
        <div className="max-w-[1080px] mx-auto px-5">
          <header className="pt-9 pb-4 border-b-2 border-black">
            <h1 className="font-display text-[34px] sm:text-[40px] font-black tracking-[-0.025em] leading-[1.05] text-black m-0">
              Stories
            </h1>
          </header>
          {/* League -> Division/Conference -> Team (11/19): links to the static browse pages. */}
          <BrowsePicker />
          <section className="pt-6 pb-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-[12px] font-extrabold tracking-[0.18em] uppercase text-steel m-0">Newest stories</h2>
              <Link prefetch={false} href="/stories" className="font-display text-[12px] font-extrabold text-orange">All stories &rarr;</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {latest.map((post) => (
                <StoryCard key={post.slug} slug={post.slug} title={post.title} category={post.category} date={post.date}
                  updatedDate={post.updatedDate} excerpt={post.excerpt} gradient={post.gradient} overlayText={post.overlayText}
                  logoSrc={post.logoSrc} logoSrc2={post.logoSrc2} coverImage={post.coverImage}
                  coverImagePosition={post.coverImagePosition} coverImageFit={post.coverImageFit} cardStyle={post.cardStyle}
                  kicker={post.kicker} showDate={true} compact />
              ))}
            </div>
          </section>
          <header className="pt-6 pb-5 border-b-2 border-black">
            <p className="font-display text-[11px] font-extrabold tracking-[0.24em] uppercase text-orange m-0 mb-2">
              ColorWay Sports
            </p>
            <h2 className="font-display text-[28px] sm:text-[32px] font-black tracking-[-0.025em] leading-[1.05] text-black m-0 mb-3">
              The Wire
            </h2>
            <p className="text-[15.5px] text-gray-medium max-w-[640px] leading-relaxed m-0 mb-2">
              Uniform news as it happens. Reveals, weekly combinations, throwbacks, and the stuff
              that goes wrong on the field. Short, fast, and checked before we post it.
            </p>
            {updated && (
              <span className="inline-flex items-center gap-[7px] font-display text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#128a4a] mb-1">
                <span className="w-[7px] h-[7px] rounded-full bg-[#16a55a] shadow-[0_0_0_3px_rgba(22,165,90,0.18)]" />
                Updated {updated.time} {updated.zone}
              </span>
            )}
            <p className="text-[15.5px] m-0 mt-2">
              <Link prefetch={false} href="/more-sports" className="inline-flex min-h-[44px] items-center font-display font-extrabold text-orange hover:underline">
                More Sports: Minor League, Women&apos;s, G League And More &rarr;
              </Link>
            </p>
          </header>

          {/* Feed + right rail, built the same way as the story template so
              Mediavine's script sees a page it already fills: the feed is an
              <article> holding real <p> paragraphs (the in-content unit's
              target), and the rail is <aside id="sidebar" class="sidebar
              widget-area"> at exactly 300px beside the content from lg up
              (Mediavine's sidebar minimum, the selector StorySidebar uses). No
              ad code lives here; Mediavine's site-wide script does the placing. */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-6 lg:gap-10 lg:items-start pt-6 pb-10">
            <article id="news-feed" className="news-feed min-w-0" aria-label="The Wire, newest first">
              {days.length === 0 && (
                <p className="text-gray-medium text-[15px] py-10">Nothing on the wire yet today.</p>
              )}
              {days.map(({ day, items: dayItems }, i) => (
                <section key={day}>
                  <h2
                    className={`font-display text-[12px] font-extrabold tracking-[0.18em] uppercase text-steel ${
                      i === 0 ? "pt-1" : "pt-6"
                    } pb-3 m-0`}
                  >
                    {day}
                  </h2>
                  {dayItems.map((item) => (
                    <WireItem key={item.slug} item={item} thumb={item.thumb} />
                  ))}
                </section>
              ))}
            </article>

            <aside id="sidebar" className="sidebar widget-area w-full lg:w-[300px]" aria-label="Most read and newsletter">
              <h3 className="font-display text-[11px] font-extrabold tracking-[0.18em] uppercase text-steel m-0 mb-3 pb-[9px] border-b border-border">
                Most read
              </h3>
              <div className="bg-white border border-border rounded-xl px-4 py-2 mb-6">
                <ul className="list-none m-0 p-0">
                  {mostRead.map((p) => (
                    <li key={p.slug} className="py-[9px] border-b border-[#f0f1f4] last:border-b-0 text-[14px] leading-snug">
                      <Link
                        prefetch={false}
                        href={`/stories/${p.slug}`}
                        className="text-black no-underline font-semibold hover:text-orange"
                      >
                        {p.title.split(":")[0]}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <InlineNewsletter
                eyebrow="The Wire, once a week"
                heading="Get the week's uniform news in one weekly email."
                body="Every reveal, combination and mess-up from the week, all in one place."
                stacked
                placement="news"
              />
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
