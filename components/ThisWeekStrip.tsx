import { ARTICLE_ROW, ARTICLE_COL } from "@/lib/articleColumn";
import Link from "next/link";
import type { NflThisWeek, WinterThisWeek, NextRecord } from "@/lib/scheduleExtras";

// The "This Week" strip under the next-game box on team schedule posts.
// NFL: the club's game, the week's uniform guide, and other special uniforms
// around the league. NBA / NHL: the club's games this week plus two links.
// Everything is built from existing data in lib/scheduleExtras.ts.

// Club colors like Bruins gold or Lakers yellow vanish on white; those fall back to ink.
function readable(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#0b0b0f";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0b0b0f" : hex;
}

function Eyebrow({ children, accent }: { children: React.ReactNode; accent: string }) {
  return (
    <p className="flex-shrink-0 whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>
      {children}
    </p>
  );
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

function Shell({ label, children }: { label: string; children: React.ReactNode }) {
  // Two short lines on phones (Jake 12/2: never push the article or ads down).
  return (
    <section aria-label={label} className={`${ARTICLE_ROW} pt-2 sm:pt-4`}>
      <div className={ARTICLE_COL}>
        <div className="rounded-xl border border-black/10 bg-white px-4 sm:px-6 py-2.5 sm:py-3.5">{children}</div>
      </div>
    </section>
  );
}

/** "Sunday, December 6" -> "Sun, Dec 6" */
const shortDates = (s: string) =>
  s.replace(
    /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|June|July|August|September|October|November|December)\b/g,
    (w) => w.slice(0, 3),
  );

/** One line that scrolls sideways inside the strip if it runs long; the page itself never scrolls. */
const ROW = "flex items-center gap-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export function NflThisWeekStrip({ data, nickname, accent: club }: { data: NflThisWeek; nickname: string; accent: string }) {
  const accent = readable(club);
  return (
    <Shell label={`This week in the NFL, Week ${data.week}`}>
      <div className="flex items-baseline justify-between gap-x-3">
        <Eyebrow accent={accent}>This Week · NFL Week {data.week}</Eyebrow>
        {data.guide && (
          <Link
            prefetch={false}
            href={data.guide.href}
            className="group inline-flex items-center gap-1 text-[14px] font-bold text-[#002fd9] underline underline-offset-2 whitespace-nowrap"
          >
            <span className="sm:hidden">Week {data.week} Guide</span>
            <span className="hidden sm:inline">{data.guide.label}</span>
            <span aria-hidden className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
          </Link>
        )}
      </div>

      {/* The club's own game is already in the box above on phones; desktop has the room. */}
      {data.mine && (
        <p className="hidden sm:block mt-1 text-[16px] leading-snug text-[#0b0b0f]">
          <span className="font-extrabold">{nickname}</span> {shortDates(data.mine.detail)}
          {data.mine.uniform && (
            <>
              {" · "}
              <span className="font-extrabold">{data.mine.uniform}</span>
              {!data.mine.confirmed && <span className="text-[#5b6270]"> (expected)</span>}
            </>
          )}
        </p>
      )}

      {data.others.length > 0 && (
        <ul className={`mt-1.5 sm:mt-2.5 ${ROW} sm:flex-wrap`} aria-label="Special uniforms around the league">
          {data.others.map((o) => (
            <li key={o.team} className="flex-shrink-0">
              <Link
                prefetch={false}
                href={o.href}
                title={`${o.team} ${o.uniform}, ${o.detail}${o.confirmed ? "" : " (expected)"}`}
                className="inline-flex max-w-[240px] items-center gap-1.5 rounded-full border border-black/10 px-2.5 py-1 text-[14px] leading-tight text-[#0b0b0f] transition-colors hover:bg-black/[0.04]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.logo} alt="" width={18} height={18} className="w-[18px] h-[18px] object-contain flex-shrink-0" />
                <span className="min-w-0 truncate">
                  <span className="font-semibold">{o.team}</span> <span className="font-extrabold">{o.uniform}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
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
  return (
    <Shell label="This week">
      <div className="flex items-baseline gap-x-3 min-w-0">
        <Eyebrow accent={accent}>This Week</Eyebrow>
        <p className="min-w-0 truncate text-[15px] leading-snug text-[#0b0b0f]">
          {data.games.map((g, i) => (
            <span key={g.day + g.matchup}>
              {i > 0 && <span className="text-[#5b6270]"> / </span>}
              <span className="font-bold" style={g.isToday ? { color: accent } : undefined}>
                {g.isToday ? g.day : g.day.replace(/, [A-Z][a-z]{2} \d+$/, "")}
              </span>{" "}
              <span className="font-extrabold">{g.matchup}</span>
              {g.uniform && <span className="text-[#5b6270]"> · {g.uniform}</span>}
            </span>
          ))}
        </p>
      </div>
      {showRecord && data.nextRecord && (
        <Link
          prefetch={false}
          href={data.nextRecord.href}
          className="mt-1 block line-clamp-2 text-[14px] font-bold leading-snug text-[#0b0b0f] underline decoration-black/20 underline-offset-2"
        >
          <SeasonText text={data.nextRecord.text} /> →
        </Link>
      )}
      {data.links.length > 0 && (
        <p className={`mt-1 ${ROW} gap-x-3`}>
          {data.links.map((l) => (
            <Link
              key={l.href}
              prefetch={false}
              href={l.href}
              className="group inline-flex flex-shrink-0 items-center gap-1 py-0.5 text-[14px] font-bold text-[#002fd9] underline underline-offset-2"
            >
              <span className="sm:hidden">{l.label.replace(/^The .*?['’]s? /, "").replace(" Uniform Tracker", " Tracker")}</span>
              <span className="hidden sm:inline">{l.label}</span>
              <span aria-hidden className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
            </Link>
          ))}
        </p>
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
      className={`group ${className} flex items-center justify-between gap-2 rounded-lg bg-[#f3f6ff] border border-[#d6dcf5] px-3 py-1.5 text-[14px] font-bold leading-snug text-[#0b0b0f] transition-colors hover:border-[#0025CC]`}
    >
      <span className="min-w-0">
        <SeasonText text={record.text} />
      </span>
      <Arrow accent={readable(accent)} />
    </Link>
  );
}
