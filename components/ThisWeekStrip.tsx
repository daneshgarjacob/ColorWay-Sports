import { ARTICLE_ROW, ARTICLE_COL } from "@/lib/articleColumn";
import Link from "next/link";
import type { NflThisWeek, WinterThisWeek, NextRecord } from "@/lib/scheduleExtras";

// The "This Week" line under the next-game box on team schedule posts.
//
// 12/3 rework: phone analytics had the old boxed strip (eyebrow, chips, link
// row) under 2% of taps while the one-line record pill in the box above
// (RecordLine, below) drew about 5%. So the strip now reads the same way: one
// plain sentence in the record pill's type and color, the whole line one tap
// target, no eyebrow or chips. It is also shorter than the old box on phones
// (Jake 12/2: never push the article or ads down).
// NFL: the week's uniform guide, named by its special uniforms. NBA / NHL: the
// club's games this week, to the league tracker; NHL adds its record line.
// Everything is built from existing data in lib/scheduleExtras.ts.

// Club colors like Bruins gold or Lakers yellow vanish on white; those fall back to ink.
function readable(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#0b0b0f";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0b0b0f" : hex;
}

function Arrow({ accent }: { accent: string }) {
  return (
    <span
      aria-hidden
      className="flex-shrink-0 text-base font-extrabold motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
      style={{ color: accent }}
    >
      →
    </span>
  );
}

/** The record pill's look: pale blue line, 14px bold ink, club-color arrow. */
const PILL =
  "group flex items-center justify-between gap-2 rounded-lg bg-[#f3f6ff] border border-[#d6dcf5] px-3 py-1.5 text-[14px] font-bold leading-snug text-[#0b0b0f] transition-colors hover:border-[#0025CC]";

function Shell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section aria-label={label} data-this-week className={`${ARTICLE_ROW} pt-2 sm:pt-3`}>
      <div className={`${ARTICLE_COL} flex flex-col gap-1.5`}>{children}</div>
    </section>
  );
}

/** One sentence, one link. `phone` is the short wording under 640px; `title` carries the full detail. */
function Line({ href, phone, full, accent, title }: { href: string; phone: React.ReactNode; full: React.ReactNode; accent: string; title?: string }) {
  // Phones: always one line (it ends in an ellipsis if a long week runs over).
  return (
    <Link prefetch={false} href={href} title={title} className={PILL}>
      <span className="min-w-0 truncate sm:whitespace-normal sm:line-clamp-2">
        <span className="sm:hidden">{phone}</span>
        <span className="hidden sm:inline">{full}</span>
      </span>
      <Arrow accent={accent} />
    </Link>
  );
}

/** "Sun, Dec 7" -> "Sun"; "Tonight" stays. */
const dowOnly = (day: string) => day.replace(/, [A-Z][a-z]{2} \d+$/, "");
/** "White (Association)" -> "White" on phones. */
const colorOnly = (u: string) => u.replace(/\s*\(.*\)$/, "");

const listJoin = (xs: string[]) =>
  xs.length <= 1 ? xs.join("") : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

export function NflThisWeekStrip({ data, accent: club }: { data: NflThisWeek; nickname: string; accent: string }) {
  const accent = readable(club);
  const specials = data.others.map((o) => `${o.team} ${o.uniform}`);
  const title = data.others.map((o) => `${o.team} ${o.uniform}, ${o.detail}${o.confirmed ? "" : " (expected)"}`).join("; ");
  const href = data.guide?.href ?? data.others[0]?.href;
  if (!href) return null;
  const lead = data.guide ? `Week ${data.week}` : "This week";
  const more = specials.length - 1;
  return (
    <Shell label={`This week in the NFL, Week ${data.week}`}>
      <Line
        href={href}
        accent={accent}
        title={title || undefined}
        phone={
          specials.length > 0 ? (
            <>
              {lead}: {specials[0]}
              {more > 0 && <span className="font-semibold text-[#5b6270]"> + {more} more</span>}
            </>
          ) : (
            <>{lead}: every team&rsquo;s uniform</>
          )
        }
        full={
          specials.length > 0 ? (
            <>
              {data.guide ? `Week ${data.week} Uniform Guide` : "This week"}: {data.guide ? specials.join(", ") : listJoin(specials)}
              {data.guide && <span className="font-semibold text-[#5b6270]"> and every other game</span>}
            </>
          ) : (
            <>Week {data.week} Uniform Guide: every team&rsquo;s uniform for every game</>
          )
        }
      />
    </Shell>
  );
}

export function WinterThisWeekStrip({
  data,
  accent: club,
  showRecord = true,
}: {
  data: WinterThisWeek;
  accent: string;
  /** NBA shows its record line inside the next-game box instead. */
  showRecord?: boolean;
}) {
  const accent = readable(club);
  const tracker = data.links.find((l) => l.label.includes("Tracker")) ?? data.links[0];
  const recordStory = data.links.find((l) => l !== tracker);
  const record = showRecord ? data.nextRecord : null;
  const phone = data.games.map((g) => `${dowOnly(g.day)} ${g.matchup}${g.uniform ? `, ${colorOnly(g.uniform)}` : ""}`).join(" · ");
  const full = data.games.map((g) => `${g.day} ${g.matchup}${g.uniform ? ` in ${g.uniform}` : ""}`).join(" · ");
  return (
    <Shell label="This week">
      {record && (
        <Link prefetch={false} href={record.href} className={PILL}>
          <span className="min-w-0">
            <SeasonText text={record.text} />
          </span>
          <Arrow accent={accent} />
        </Link>
      )}
      {tracker ? (
        <Line
          href={tracker.href}
          accent={accent}
          title={tracker.label}
          phone={<>This week: {phone}</>}
          full={<>This week: {full}</>}
        />
      ) : (
        <p className="m-0 px-3 py-1.5 text-[14px] font-bold leading-snug text-[#0b0b0f] line-clamp-2">This week: {full}</p>
      )}
      {showRecord && !record && recordStory && (
        <Line href={recordStory.href} accent={accent} phone={recordStory.label} full={recordStory.label} />
      )}
    </Shell>
  );
}

/** Phones drop the trailing "this season" so the record fits one line; the box is about this season anyway. */
function SeasonText({ text }: { text: string }) {
  const m = /^(.*?)( this season)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <span className="hidden sm:inline">{m[2]}</span>
    </>
  );
}

/** "5-1 in the black jersey this season →", one compact line in the next-game box. */
export function RecordLine({ record, accent, className = "mt-3" }: { record: NextRecord; accent: string; className?: string }) {
  return (
    <Link
      prefetch={false}
      href={record.href}
      className={`${PILL} ${className}`}
    >
      <span className="min-w-0">
        <SeasonText text={record.text} />
      </span>
      <Arrow accent={readable(accent)} />
    </Link>
  );
}
