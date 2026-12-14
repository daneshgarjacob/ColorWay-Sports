import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import InlineNewsletter from "@/components/InlineNewsletter";
import { OnThisDayEntryBlock } from "@/components/OnThisDay";
import { ARTICLE_COL } from "@/lib/articleColumn";
import { PUBLISHER_SCHEMA, SITE } from "@/lib/articleMeta";
import {
  OTD_PATH,
  otdDescription,
  otdEntries,
  otdLabel,
  otdNeighbors,
  otdSlug,
  otdTitle,
} from "@/lib/onThisDay";

// Shared body for /on-this-day (today) and /on-this-day/[date]. A plain
// centered text column (same width as a story) so in-content ads can place.

export default function DayView({ mmdd, isToday }: { mmdd: string; isToday: boolean }) {
  const entries = otdEntries(mmdd);
  const { prev, next } = otdNeighbors(mmdd);
  const label = otdLabel(mmdd);
  const datedUrl = `${SITE}${OTD_PATH}/${otdSlug(mmdd)}`;
  // The index (today) is its own page; its canonical is /on-this-day.
  const pageUrl = isToday ? `${SITE}${OTD_PATH}` : datedUrl;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        url: pageUrl,
        name: otdTitle(mmdd),
        description: otdDescription(mmdd),
        isPartOf: { "@type": "WebSite", name: "ColorWay Sports", url: SITE },
        publisher: PUBLISHER_SCHEMA,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: entries.map((e, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: `${e.year}: ${e.headline}`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE },
          { "@type": "ListItem", position: 2, name: "On This Day In Uniforms", item: `${SITE}${OTD_PATH}` },
          { "@type": "ListItem", position: 3, name: label, item: datedUrl },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main className="pb-20 px-5">
        <div className={ARTICLE_COL}>
          <header className="pt-9 pb-5 border-b-2 border-black">
            <p className="font-display text-[12px] font-extrabold tracking-[0.24em] uppercase text-orange m-0 mb-2">
              {isToday ? `Today · ${label}` : "On This Day In Uniforms"}
            </p>
            <h1 className="font-display text-[32px] sm:text-[40px] font-black tracking-[-0.025em] leading-[1.08] text-black m-0 mb-3">
              {otdTitle(mmdd)}
            </h1>
            <p className="text-[18px] text-gray-medium leading-relaxed m-0">
              Logo unveilings, jersey debuts, retired numbers and rebrands from {label} in years past. Every item links to the source that confirms the date.
            </p>
          </header>

          <article className="prose prose-lg max-w-none text-foreground leading-relaxed">
            <div className="not-prose">
              {entries.length === 0 ? (
                <p className="text-[18px] text-gray-medium py-8 m-0">
                  We have nothing confirmed for {label} yet. Try the days around it below.
                </p>
              ) : (
                entries.map((e) => <OnThisDayEntryBlock key={`${e.year}-${e.headline}`} entry={e} />)
              )}
            </div>
          </article>

          <nav aria-label="Other days" className="flex items-center justify-between gap-4 pt-6 mt-2 border-t border-border text-[16px] font-bold">
            {prev ? (
              <Link prefetch={false} href={`${OTD_PATH}/${otdSlug(prev)}`} className="text-orange no-underline hover:text-blue-dark">
                ← {otdLabel(prev)}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link prefetch={false} href={`${OTD_PATH}/${otdSlug(next)}`} className="text-orange no-underline hover:text-blue-dark text-right">
                {otdLabel(next)} →
              </Link>
            ) : (
              <span />
            )}
          </nav>

          <section className="pt-10">
            <InlineNewsletter
              eyebrow="Every Sunday"
              heading="Get the week's best jerseys in one email."
              body="The week's uniform news, the looks worth seeing and what is coming next."
              placement="on-this-day"
            />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
