import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MvSlot from "@/components/MvSlot";
import { Fragment } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/articleMeta";
import { teamPagePath, type MyTeamCard } from "@/lib/myTeams";
import { ORDER, LEAGUE_NAME, LEAGUE_LOGO, tonightMatchups, type Matchup } from "@/lib/tonight";
import { nbaCourtFor, NBA_SLUG_TRI } from "@/lib/nbaCourts.mjs";
import { smallCopy } from "@/lib/imageVariants";
import { revalidatePageWithin } from "@/lib/gameDayTitle";
import { getAllPosts } from "@/lib/posts";

// Tonight (Jake 11/4, ESPN's Scores tab for uniforms): every game on today's
// slate across leagues, both teams' jerseys side by side (lib/tonight.ts).
// Refreshes after midnight Eastern like the homepage.

const TITLE = "Today's Uniforms: What Every Team Is Wearing Today";
const DESCRIPTION = "Every NFL, NBA, NHL and college football game today, with the jersey each team is wearing. Updated daily.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/tonight" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/tonight", type: "website", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [SHARE_IMAGE] },
};

// 11/12 Jake: the old cards boxed each jersey in its own bordered square and
// looked cheap. Now one card per game, both jerseys standing on a shared Mist
// stage (multiply blend drops the product shots' white backgrounds).
function Side({ c, solo }: { c?: MyTeamCard; solo?: boolean }) {
  if (!c) return <div className="flex-1" />;
  return (
    <Link prefetch={false} href={teamPagePath(c.id)} className="group flex-1 min-w-0 flex flex-col items-center text-center">
      <div className="w-full h-[150px] sm:h-[170px] flex items-end justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.next?.img ?? c.logo} alt={`${c.name} ${c.next?.look ?? ""}`} className={c.next?.img ? "max-h-full max-w-[88%] object-contain mix-blend-multiply transition-transform duration-300 group-hover:-translate-y-1" : "w-[55%] h-[55%] object-contain"} loading="lazy" />
      </div>
      <div className="mt-3 flex items-center justify-center gap-1.5 min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.logo} alt="" className="w-5 h-5 object-contain flex-shrink-0" loading="lazy" />
        <span className="font-display font-black text-[15px] leading-tight truncate group-hover:text-[#0025CC] transition-colors">{c.nickname}</span>
      </div>
      <div className="text-[12px] leading-snug text-steel mt-0.5">{c.next?.look}</div>
      {solo && <div className="text-[11px] text-steel mt-0.5">{c.next?.opp}</div>}
    </Link>
  );
}

// NBA games show the floor they are played on under the jerseys, the way the
// 2026 playoff trackers did (Jake 12/9). lib/nbaCourts.mjs decides the court and
// returns null when we are not sure, so those cards stay as they were.
function Court({ g }: { g: Matchup }) {
  if (g.league !== "NBA" || !g.away || g.away === g.home) return null;
  const tri = NBA_SLUG_TRI[g.home.id.split(":")[1] as keyof typeof NBA_SLUG_TRI];
  const n = g.home.next;
  const court = tri && n?.date ? nbaCourtFor(tri, n.date, n.call) : null;
  if (!court) return null;
  return (
    <figure className="mx-3 -mt-1 mb-4">
      <div className="rounded-xl overflow-hidden bg-[#0b1a2f] aspect-[2/1]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={smallCopy(court.src, 600)}
          alt={`${court.label} for ${g.away.nickname} at ${g.home.nickname}`}
          className={`w-full h-full ${court.fit === "contain" ? "object-contain" : "object-cover"}`}
          style={{ objectPosition: court.pos }}
          loading="lazy"
          decoding="async"
        />
      </div>
      <figcaption className="mt-1.5 text-center font-display text-[12px] font-extrabold uppercase tracking-[0.12em] text-steel">{court.label}</figcaption>
    </figure>
  );
}

// Where each league section sends you next (Jake 11/12: "you shouldn't just be
// stuck on that page"). The red dot marks the daily tracker, same as the menus.
function leagueLinks(l: string, cfbWeek?: string): { label: string; href: string; live?: boolean }[] {
  const T: Record<string, { label: string; href: string; live?: boolean }[]> = {
    NFL: [{ label: "NFL Uniform Tracker", href: "/stories/nfl-uniform-tracker-2026", live: true }, { label: "Uniform Schedule", href: "/stories/nfl-uniform-schedule-2026" }, { label: "Team Calendars", href: "/nfl-tracker" }],
    NBA: [{ label: "NBA Uniform Tracker", href: "/stories/nba-uniform-tracker-2026-27", live: true }, { label: "Uniform Schedule", href: "/stories/nba-uniform-schedule-2026-27" }, { label: "Team Calendars", href: "/nba-tracker" }],
    NHL: [{ label: "NHL Uniform Tracker", href: "/stories/nhl-uniform-tracker-2026-27", live: true }, { label: "Uniform Schedule", href: "/stories/nhl-uniform-schedule-2026-27" }, { label: "Team Calendars", href: "/nhl-tracker" }],
    MLB: [{ label: "MLB Uniform Tracker", href: "/stories/mlb-uniform-tracker-2026", live: true }, { label: "Uniform Schedule", href: "/stories/mlb-uniform-schedule-2026" }, { label: "Team Calendars", href: "/mlb-tracker" }],
    CFB: [...(cfbWeek ? [{ label: "This Week's Uniforms", href: `/stories/${cfbWeek}`, live: true }] : []), { label: "College Football Stories", href: "/stories?league=college" }],
  };
  return T[l] ?? [];
}

export default async function TonightPage() {
  const now = new Date();
  const etNow = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  const toMidnight = (24 * 3600) - (etNow.getHours() * 3600 + etNow.getMinutes() * 60);
  await revalidatePageWithin(Math.max(300, toMidnight + 120));
  const games = tonightMatchups(now);
  // Newest weekly college guide ("college-football-week-11-uniforms-2026").
  const cfbWeek = getAllPosts()
    .filter((p) => /^college-football-week-\d+-uniforms/.test(p.slug))
    .sort((a, b) => Number(b.slug.match(/week-(\d+)/)![1]) - Number(a.slug.match(/week-(\d+)/)![1]))[0]?.slug;
  const leagues = ORDER.filter((l) => games.some((g) => g.league === l));
  const dateLabel = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/New_York" });
  const LABEL = "font-display text-[11px] font-black tracking-[0.18em] uppercase";

  return (
    <>
      <Header />
      <main className="max-w-[1200px] mx-auto px-5 py-6">
        <div className={`${LABEL} text-steel`}>{dateLabel}</div>
        <h1 className="font-display font-black text-[28px] sm:text-[38px] leading-tight mt-1">Today&apos;s Uniforms</h1>
        <p className="text-[15px] mt-1 mb-4">Every game today and what both teams are wearing. Tap a team for its page.</p>
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {leagues.map((l) => (
            <a key={l} href={`#${l.toLowerCase()}`} className="shrink-0 rounded-full border border-border pl-2 pr-4 py-1.5 font-display text-[13px] font-extrabold flex items-center gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LEAGUE_LOGO[l]} alt="" className="w-5 h-5 object-contain" />
              {LEAGUE_NAME[l] ?? l} · {games.filter((g) => g.league === l).length}
            </a>
          ))}
        </div>
        {!games.length && <p className="font-display font-black text-[20px]">No games today. Check back tomorrow.</p>}
        {leagues.map((l, li) => (
          <Fragment key={l}>
          {/* Mediavine in-feed spot (11/6) between league sections, never after the last. */}
          {li > 0 && <MvSlot className="mb-8" />}
          <section id={l.toLowerCase()} className="mb-8">
            <div className={`${LABEL} border-b-2 border-black pb-2 mb-4 flex items-center gap-2.5`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LEAGUE_LOGO[l]} alt="" className="w-8 h-8 object-contain" />
              {LEAGUE_NAME[l] ?? l}
              <div className="ml-auto flex flex-wrap justify-end gap-x-4 gap-y-1 normal-case tracking-normal text-[13px] font-extrabold">
                {leagueLinks(l, cfbWeek).map((x) => (
                  <Link prefetch={false} key={x.href} href={x.href} className="flex items-center gap-1.5 text-[#0b0b0f] hover:text-[#0025CC] transition-colors">
                    {x.live && <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#E11D2E] shadow-[0_0_0_3px_rgba(225,29,46,0.18)]" />}
                    {x.label} <span aria-hidden="true">&rarr;</span>
                  </Link>
                ))}
              </div>
            </div>
            {/* items-start: NBA cards with a court strip are taller; the others keep their own height. */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
              {games.filter((g) => g.league === l).map((g) => (
                <div key={g.home.id + (g.away?.id ?? "")} className="rounded-2xl bg-white border border-black/[0.07] shadow-[0_1px_3px_rgba(0,0,0,0.04)] overflow-hidden hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-shadow">
                  <div className="flex items-center justify-between px-4 pt-3 text-[10.5px] font-black uppercase tracking-[0.14em] text-steel font-display">
                    <span>{(g.home.next?.when ?? "").replace(/^Today,?\s*/, "Tonight ")}</span>
                    {g.home.next?.confirmed && <span className="text-[#0025CC]">Confirmed</span>}
                  </div>
                  <div className="mx-3 mt-2 mb-4 rounded-xl bg-[#F4F5F7] px-2 pt-4 pb-4 flex items-start gap-1">
                    {g.away && g.away !== g.home ? (
                      <>
                        <Side c={g.away} />
                        <div className="self-center mt-[-40px] font-display font-black text-[12px] tracking-[0.16em] text-black/35">AT</div>
                        <Side c={g.home} />
                      </>
                    ) : (
                      <Side c={g.home} solo />
                    )}
                  </div>
                  <Court g={g} />
                </div>
              ))}
            </div>
          </section>
          </Fragment>
        ))}
      </main>
      <Footer />
    </>
  );
}
