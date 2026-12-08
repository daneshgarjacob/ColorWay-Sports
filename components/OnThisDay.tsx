import Link from "next/link";
import {
  OTD_PATH,
  otdEntries,
  otdLabel,
  otdSlug,
  otdTile,
  otdToday,
  type OnThisDayEntry,
} from "@/lib/onThisDay";

// On This Day In Uniforms (draft, 12/7). Two pieces:
//  - OnThisDayEntryBlock: one full entry, used by /on-this-day and
//    /on-this-day/[date].
//  - OnThisDayCard: today's lead entry in one small card. On the homepage
//    (12/7, owner approved), right under the Jersey of the Day card.

// The day pages wrap these blocks in article.prose (Mediavine's in-content
// selector), and the global .prose h2 / .prose p rules are unlayered, so they
// beat plain Tailwind utilities: .prose h2 added a 2.75em top margin (about
// 90px of dead space between the year label and the headline) and swapped in
// the serif font. The trailing-! utilities below win over those rules, and the
// label is a div so .prose p never touches it.
// Optional entry photo (12/7): full width of the entry, credit small and
// centered under it, same as story photo credits. Entries without `image`
// render nothing here.
function OtdImage({ entry, className = "", showCredit = true }: { entry: OnThisDayEntry; className?: string; showCredit?: boolean }) {
  if (!entry.image) return null;
  return (
    <figure className={`m-0! ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={entry.image}
        alt={entry.imageAlt ?? entry.headline}
        width={entry.imageWidth}
        height={entry.imageHeight}
        loading="lazy"
        decoding="async"
        className="block w-full h-auto rounded-lg m-0!"
      />
      {showCredit && entry.imageCredit && (
        <figcaption className="mt-2 mb-0 text-center text-xs text-black/50 leading-snug px-2">
          {entry.imageCreditUrl ? (
            <a href={entry.imageCreditUrl} rel="nofollow noopener" target="_blank" className="underline hover:text-black">
              {entry.imageCredit}
            </a>
          ) : (
            entry.imageCredit
          )}
        </figcaption>
      )}
    </figure>
  );
}

export function OnThisDayEntryBlock({ entry }: { entry: OnThisDayEntry }) {
  return (
    <section className="py-6 border-b border-border last:border-b-0">
      <div className="font-display text-[12px] font-extrabold tracking-[0.2em] uppercase text-orange leading-normal mb-2">
        {entry.year} · {entry.league}
      </div>
      <h2 className="font-display! text-[24px]! sm:text-[28px]! font-black! tracking-[-0.02em]! leading-[1.15]! text-black! mt-0! mb-3!">
        {entry.headline}
      </h2>
      <OtdImage entry={entry} className="mb-4!" />
      <p className="text-[18px]! leading-[1.65]! text-foreground! mt-0! mb-3!">{entry.text}</p>
      <p className="text-[15px]! leading-normal! text-gray-medium! m-0!">
        Source:{" "}
        <a
          href={entry.sourceUrl}
          rel="nofollow noopener"
          target="_blank"
          className="text-orange underline underline-offset-2 hover:text-blue-dark"
        >
          {entry.sourceName}
        </a>
        {entry.relatedSlug && (
          <>
            {" · "}
            <Link
              prefetch={false}
              href={`/stories/${entry.relatedSlug}`}
              className="text-orange font-semibold underline underline-offset-2 hover:text-blue-dark"
            >
              Read our story
            </Link>
          </>
        )}
      </p>
    </section>
  );
}

/**
 * Today's first entry in one card (Eastern date). Renders nothing on a day with
 * no entry, so it is safe to drop anywhere. Pass `mmdd` to show a set day
 * (the newsletter builder can pass the send date).
 */
export function OnThisDayCard({ mmdd, className = "" }: { mmdd?: string; className?: string }) {
  const today = otdToday();
  const day = mmdd ?? today;
  const entries = otdEntries(day);
  if (entries.length === 0) return null;
  const lead = entries[entries.length - 1]; // most recent year first in the card
  const tile = otdTile(lead);
  // Today's entries live at /on-this-day itself; other days at their dated page.
  const href = day === today ? OTD_PATH : `${OTD_PATH}/${otdSlug(day)}`;
  // Same frame and type scale as the homepage Jersey of the Day card above it.
  return (
    <div className={`rounded-xl border border-border bg-white p-3 ${className}`}>
      <Link prefetch={false} href={href} className="group flex items-center gap-3 no-underline" aria-label={`On this day in uniform history, ${otdLabel(day)}: ${lead.headline}`}>
        {/* Jake 12/7: compact row so the card doesn't outweigh the lead story; no credit line here (it shows on the day page). */}
        {/* Jake 12/8: a visual every day, 80px so the card stays as short as the text-only row. Entry photo, else team/league logos (lib/onThisDay otdTile). */}
        {tile?.kind === "image" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tile.src}
            srcSet={tile.srcSet}
            sizes="80px"
            alt={tile.alt}
            width={80}
            height={80}
            loading="lazy"
            decoding="async"
            className="block h-20 w-20 shrink-0 rounded-lg object-cover m-0!"
          />
        )}
        {tile?.kind === "logos" && (
          <span className="flex h-20 w-20 shrink-0 items-center justify-center gap-1 rounded-lg border border-border bg-[#f7f8fa] p-2">
            {tile.logos.map((l) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={l.src}
                src={l.src}
                alt={l.alt}
                width={tile.logos.length > 1 ? 30 : 56}
                height={tile.logos.length > 1 ? 30 : 56}
                loading="lazy"
                decoding="async"
                className={`block object-contain m-0! ${tile.logos.length > 1 ? "h-[30px] w-[30px]" : "h-14 w-14"}`}
              />
            ))}
          </span>
        )}
        <span className="block min-w-0">
          <span className="block font-display text-[10px] font-extrabold uppercase tracking-[0.16em] text-orange">
            On This Day &middot; {lead.year}
          </span>
          <span className="mt-1 block font-display text-[15px] font-extrabold text-black leading-tight group-hover:text-orange transition-colors">
            {lead.headline}
          </span>
          <span className="mt-1.5 block font-display text-[12px] font-extrabold text-orange">More from this day &rarr;</span>
        </span>
      </Link>
    </div>
  );
}
