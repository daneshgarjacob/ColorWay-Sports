import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/articleMeta";
import InlineNewsletter from "@/components/InlineNewsletter";
import MvSlot from "@/components/MvSlot";
import TrackerRail from "@/components/TrackerRail";
import TeamWearBox from "@/components/TeamWearBox";
import TeamMoreBlock from "@/components/TeamMoreBlock";
import TeamUniformAlerts from "@/components/TeamUniformAlerts";
import { TEAM_ALERTS_LIVE } from "@/lib/teamAlerts";
import { buildTeamMoreLinks } from "@/lib/teamMoreLinks";
import { getPostBySlug } from "@/lib/posts";
import { isNoindexTestTeam } from "@/lib/nflTrackerNoindex";
import { getNflLatestFromTracker, nflComboSentence } from "@/lib/nflTeamLatest";
import { nflTrackerFaq } from "@/lib/trackerWearFaq";
import TrackerRecordsSection, {
  trackerRecordFaq,
  trackerRecordTeam,
  type TrackerFaqItem,
} from "@/components/TrackerRecordsSection";
import {
  allNflTeamKeys,
  nflTeamByKey,
  nflUniformUsage,
  nflGamesByMonth,
  type NflGame,
} from "@/lib/nflTrackerTeamIndex";

// The visual counterpart to a team's uniform schedule post: eighteen weeks laid
// out as a calendar you can read at a glance, colored by the jersey. Same data,
// different job — the post argues, this page answers "which week is which look".

export const dynamic = "force-static";

export function generateStaticParams() {
  return allNflTeamKeys().map((team) => ({ team }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ team: string }>;
}): Promise<Metadata> {
  const { team } = await params;
  const entry = nflTeamByKey(team);
  if (!entry) return {};
  const confirmed = entry.games.filter((g) => g.confirmed).length;
  const title = `What Are The ${entry.nickname} Wearing This Week? ${entry.name} 2026 Uniform Calendar`;
  const description = `What the ${entry.nickname} are wearing this week and every week of 2026: the helmet, jersey and pants for all 18 weeks, ${confirmed} confirmed by the team, plus what they wore last game.`;
  return {
    title,
    description,
    // Self-canonical (12/22). It used to point at the club's schedule post, but the
    // page is noindex, and noindex plus a canonical to another URL is a mixed
    // signal; Mediavine also reads the canonical as the page's URL and credited
    // these pages' ads to the schedule post. noindex alone keeps the two from
    // competing in search (Jake 11/4).
    alternates: { canonical: `/nfl-tracker/${team}` },
    // Team trackers are noindex since 2026-12-20 (lib/nflTrackerNoindex.ts). Links are still followed.
    ...(isNoindexTestTeam(team)
      ? { robots: { index: false, follow: true, googleBot: { index: false, follow: true } } }
      : {}),
    openGraph: { title, description, url: `/nfl-tracker/${team}`, type: "article", images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
  };
}

// Each week's league-wide guide ("nfl-week-14-uniforms-2026"), when one has been
// written. Clarity (12/14) showed ~40% of phone taps on these pages landing on a
// card's jersey photo or label, which went nowhere; the card now opens that
// week's guide, at this club's own game section when the guide has one.
// Parsed once per build and shared by all 32 team pages.
const weekGuideCache = new Map<number, Promise<{ slug: string; headings: { id: string; text: string }[] } | null>>();

function loadWeekGuide(week: number) {
  let hit = weekGuideCache.get(week);
  if (!hit) {
    const slug = `nfl-week-${week}-uniforms-2026`;
    hit = getPostBySlug(slug).then((p) =>
      p ? { slug, headings: p.headings.filter((h) => h.level === 3).map(({ id, text }) => ({ id, text })) } : null,
    );
    weekGuideCache.set(week, hit);
  }
  return hit;
}

/** Link to the week's guide, deep-linked to the game when the guide has a section
 *  heading naming both this club (full name) and the opponent. Null when no guide. */
async function weekGuideHref(game: NflGame, teamName: string): Promise<string | null> {
  if (game.bye) return null;
  const guide = await loadWeekGuide(game.week);
  if (!guide) return null;
  const section = guide.headings.find((h) => h.text.includes(teamName) && h.text.includes(game.opponent));
  return `/stories/${guide.slug}${section ? `#${section.id}` : ""}`;
}

function WeekCard({ game, guideHref }: { game: NflGame; guideHref?: string | null }) {
  const isPale = game.background.toLowerCase().startsWith("#f") || game.background.toLowerCase().startsWith("#e");
  const className =
    "rounded-xl px-3 py-3 text-center min-h-[104px] flex flex-col justify-center" +
    (guideHref ? " transition-[filter] hover:brightness-95 active:brightness-90" : "");
  const style = {
    background: game.background,
    color: game.textColor,
    border: isPale ? "1px solid #dfe3ea" : "none",
    opacity: game.bye ? 0.55 : 1,
  };
  const body = (
    <>
      {game.img && (
        <div className="mx-auto mb-2 h-[72px] w-[72px] rounded-lg bg-white/90 flex items-center justify-center overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={game.img}
            alt={`${game.uniform} jersey, ${game.matchup}`}
            className="max-h-[66px] max-w-[66px] object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      )}
      <div className="text-[10px] font-bold tracking-[0.1em] opacity-80">WEEK {game.week}</div>
      <div className="text-[14px] font-extrabold my-1 leading-tight">{game.matchup}</div>
      <div className="text-[11px] font-bold uppercase tracking-[0.04em] leading-tight">
        {game.confirmed && <span aria-label="Confirmed">★ </span>}
        {game.uniform}
      </div>
      <div className="text-[10px] font-semibold opacity-70 mt-1.5 leading-tight">
        {game.date ?? game.window}
      </div>
      {guideHref && (
        <div
          aria-hidden
          className="text-[10px] font-extrabold uppercase tracking-[0.06em] mt-1.5 leading-tight underline underline-offset-2 decoration-current/50"
        >
          {`Week ${game.week} Guide →`}
        </div>
      )}
    </>
  );
  if (!guideHref) {
    return (
      <div className={className} style={style}>
        {body}
      </div>
    );
  }
  return (
    <Link
      prefetch={false}
      href={guideHref}
      className={className}
      style={style}
      aria-label={`Week ${game.week}, ${game.matchup}: ${game.uniform}${game.confirmed ? " (confirmed)" : ""}. See every team's Week ${game.week} uniforms`}
    >
      {body}
    </Link>
  );
}

export default async function NflTeamCalendarPage({
  params,
}: {
  params: Promise<{ team: string }>;
}) {
  const { team } = await params;
  const entry = nflTeamByKey(team);
  if (!entry) notFound();

  const usage = nflUniformUsage(entry);
  const months = nflGamesByMonth(entry);
  const played = entry.games.filter((g) => !g.bye);
  const homeGames = played.filter((g) => g.home).length;
  const roadGames = played.length - homeGames;
  const confirmed = played.filter((g) => g.confirmed).length;
  const guideHrefs = new Map(
    await Promise.all(entry.games.map(async (g) => [g.week, await weekGuideHref(g, entry.name)] as const)),
  );

  // This week's game, from the same week grid the calendar below is built from,
  // plus the club's last played game out of the NFL tracker. Without these the
  // page answered "what are they wearing this week" with a confirmed-games count
  // and never named the jersey, even when the club had announced it.
  const tracker = await getPostBySlug("nfl-uniform-tracker-2026");
  const latest = tracker ? getNflLatestFromTracker(tracker.contentHtml, entry.name) : null;
  // "Today" is the build date, the same basis the schedule posts use: the site
  // redeploys many times a day and every deploy re-renders these pages.
  const { headline, faq: wearFaq } = nflTrackerFaq({
    entry,
    latest,
    now: new Date(),
    playedCount: played.length,
    confirmedCount: confirmed,
    homeGames,
    roadGames,
    usage: usage.map((u) => ({ uniform: u.uniform, total: u.total })),
    confirmedGames: played
      .filter((g) => g.confirmed)
      .map((g) => ({ week: g.week, matchup: g.matchup, uniform: g.uniform })),
  });

  // Win-loss in each look the club has worn (content/data/uniform-records-2026.json),
  // added under the calendar with its own questions on the end of the FAQ.
  const recordTeam = trackerRecordTeam("nfl", entry.name);
  const faq: TrackerFaqItem[] = [
    ...wearFaq,
    ...(recordTeam ? trackerRecordFaq(recordTeam, entry.scheduleSlug) : []),
  ];

  return (
    <>
      <Header />
      <main className="pb-20">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faq.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            }),
          }}
        />

        <section
          className="px-5 pt-12 pb-10"
          style={{ background: `linear-gradient(135deg, ${entry.color} 0%, ${entry.color}dd 100%)` }}
        >
          <div className="max-w-[980px] mx-auto">
            <Link prefetch={false}
              href="/stories/nfl-uniform-schedule-2026"
              className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70 hover:text-white transition-colors"
            >
              &larr; NFL Uniform Schedules
            </Link>
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-sm mt-5 mb-1">
              <img src={entry.logo} alt="" className="w-11 h-11 object-contain" />
            </div>
            <h1 className="text-white text-[34px] sm:text-[44px] font-extrabold leading-[1.08] mt-3 mb-2">
              {entry.name} 2026 Uniform Calendar
            </h1>
            <p className="text-white/80 text-[15px] max-w-[620px] m-0">
              All 18 weeks laid out, colored by the jersey they wear. A star means the{" "}
              {entry.nickname} have confirmed it.
            </p>
            <a
              href={`/stories/${entry.scheduleSlug}`}
              className="mt-5 inline-block rounded-xl bg-white px-5 py-3 text-[16px] font-extrabold leading-snug shadow-sm transition-opacity hover:opacity-90"
              style={{ color: entry.color }}
            >
              {`Full ${entry.nickname} Uniform Schedule: Every Game, The Next Look And Our Grades`} &rarr;
            </a>

            <div className="flex flex-wrap gap-x-8 gap-y-3 mt-7">
              {[
                ["Uniforms", usage.length],
                ["Confirmed games", confirmed],
                ["At home", homeGames],
                ["On the road", roadGames],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <div className="text-white text-[26px] font-extrabold leading-none">{value}</div>
                  <div className="text-white/60 text-[11px] font-bold uppercase tracking-[0.12em] mt-1">
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* This week's look, in the same box and the same words the club's
            schedule post uses. The FAQ below carries the written answers. */}
        <TeamWearBox
          accent={entry.color}
          badge={
            latest
              ? `Updated every game · ${latest.logged} ${latest.logged === 1 ? "game" : "games"} logged`
              : "Updated every game"
          }
          headline={headline}
          lastGame={
            latest && {
              eyebrow: `Last game · ${latest.day} · ${latest.home ? "vs" : "at"} ${latest.opponent.split(" ").slice(-1)[0]}`,
              sentence: `The ${latest.nickname} wore ${nflComboSentence(latest)}`,
              detail: `Final: ${latest.final}.`,
              img: latest.img,
              alt: `${latest.team} ${latest.jersey.toLowerCase()} jersey worn ${latest.day} ${latest.home ? "against" : "at"} the ${latest.opponent}, from the ColorWay Sports NFL uniform tracker`,
            }
          }
          answers={[]}
          link={latest ? { href: latest.trackerHref, label: "See the game in the NFL uniform tracker" } : null}
          extraLinks={[
            { href: `/stories/${entry.scheduleSlug}`, label: `${entry.nickname} Uniform Schedule: Every Game` },
            ...(recordTeam ? [{ href: `/uniform-records/${recordTeam.slug}`, label: `The ${entry.nickname}' Record In Every Uniform` }] : []),
          ]}
        />

        {/* Body + desktop ad rail, same as a story page (components/TrackerRail.tsx). */}
        <TrackerRail slugs={[entry.scheduleSlug, "nfl-uniform-schedule-2026"]}>
        <nav className="max-w-[980px] mx-auto px-5 pt-6 flex gap-3 flex-wrap">
          <a
            href={`/stories/${entry.scheduleSlug}`}
            className="flex-1 min-w-[220px] text-center bg-[#0025CC] text-white text-[15px] font-bold px-5 py-3 rounded-xl hover:opacity-90 transition-opacity"
          >
            {entry.nickname}{" "}Uniform Schedule &rarr;
          </a>
          <a
            href="#calendar"
            className="flex-1 min-w-[220px] text-center border-2 border-[#0025CC] text-[#0025CC] text-[15px] font-bold px-5 py-3 rounded-xl hover:bg-[#0025CC]/5 transition-colors"
          >
            Jump to the Calendar &darr;
          </a>
        </nav>

        <section id="calendar" className="max-w-[980px] mx-auto px-5 pt-12 scroll-mt-28">
          <h2 className="text-[26px] font-extrabold text-blue-dark mb-1">
            The {entry.nickname} Uniform Calendar, Month by Month
          </h2>
          <p className="text-[14px] text-gray-medium mb-7">
            Weeks without a confirmed announcement show the standard set for that venue. Dates are
            the league week window unless the club has named a kickoff.
          </p>

          {/* In-content ad spots inside the calendar (MvSlot), which on a phone
              runs well over a screen per two months with nothing to place in. */}
          {months.map(({ month, games }, mi) => (
            <div key={month}>
            <div className="mb-8">
              <h3 className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-[#5b6474] mb-3">
                {month}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {games.map((g) => (
                  <WeekCard key={g.week} game={g} guideHref={guideHrefs.get(g.week)} />
                ))}
              </div>
            </div>
            {mi === 1 && months.length > 2 && <MvSlot className="mb-8" />}
            {mi === 3 && months.length > 4 && <MvSlot device="mobile" className="mb-8" />}
            </div>
          ))}
        </section>

        <section id="usage" className="max-w-[980px] mx-auto px-5 pt-6 scroll-mt-28">
          <h2 className="text-[26px] font-extrabold text-blue-dark mb-5">
            Every {entry.nickname} Uniform in 2026
          </h2>
          <div className="flex flex-col gap-2.5">
            {usage.map((u) => (
              <div
                key={u.uniform}
                className="flex items-center gap-4 rounded-xl border border-black/[0.08] bg-white px-4 py-3"
              >
                <span
                  aria-hidden
                  className="w-10 h-10 rounded-lg flex-shrink-0 border border-black/10"
                  style={{ background: u.background }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-blue-dark leading-tight">
                    {u.uniform}
                  </span>
                  <span className="block text-[12px] text-gray-medium mt-0.5">
                    {u.confirmed} of {u.total} officially confirmed
                  </span>
                </span>
                <span className="text-[22px] font-extrabold text-blue-dark leading-none">
                  {u.total}
                </span>
              </div>
            ))}
          </div>
        </section>

        {recordTeam && <TrackerRecordsSection team={recordTeam} />}

        <div className="max-w-[980px] mx-auto px-5 pt-10">
          {/* Team Alerts replace the general signup here once switched on (lib/teamAlerts.ts). */}
          {TEAM_ALERTS_LIVE ? (
            <TeamUniformAlerts pageTeam={{ id: `nfl:${entry.slug}`, name: entry.name, nickname: entry.nickname }} />
          ) : (
            <InlineNewsletter placement="tracker" />
          )}
        </div>

        <section className="max-w-[980px] mx-auto px-5 pt-10">
          <h2 className="text-[26px] font-extrabold text-blue-dark mb-5">
            Frequently Asked Questions
          </h2>
          <div className="flex flex-col gap-4">
            {faq.map((f, fi) => (
              <div key={f.q}>
                {fi === 3 && faq.length > 5 && <MvSlot className="mb-4" />}
                <h3 className="text-[16px] font-bold text-blue-dark mb-1.5">{f.q}</h3>
                <p className="text-[15px] text-black/70 leading-relaxed m-0">
                  {f.a}
                  {f.link ? (
                    <>
                      {" "}
                      <Link prefetch={false} href={f.link.href} className="text-[#0025CC] font-semibold hover:underline">
                        {f.link.label} &rarr;
                      </Link>
                    </>
                  ) : null}
                </p>
              </div>
            ))}
          </div>
        </section>

        <div className="max-w-[980px] mx-auto px-5">
          <TeamMoreBlock data={buildTeamMoreLinks(entry.slug, { exclude: [`/nfl-tracker/${entry.key}`] })} />
        </div>

        <section className="max-w-[980px] mx-auto px-5 pt-10">
          <p className="text-[14px] text-black/60 m-0">
            For the full breakdown of why each jersey lands where it does, read the{" "}
            <Link prefetch={false}
              href={`/stories/${entry.scheduleSlug}`}
              className="text-[#0025CC] font-semibold hover:underline"
            >
              {entry.name} 2026 uniform schedule
            </Link>
            . Every other club is in the{" "}
            <Link prefetch={false}
              href="/stories/nfl-uniform-schedule-2026"
              className="text-[#0025CC] font-semibold hover:underline"
            >
              league-wide NFL uniform schedule
            </Link>
            .
          </p>
        </section>
        </TrackerRail>
      </main>
      <Footer />
    </>
  );
}
