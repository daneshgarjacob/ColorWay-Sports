import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import InlineNewsletter from "@/components/InlineNewsletter";
import MvSlot from "@/components/MvSlot";
import TrackerRail from "@/components/TrackerRail";
import TeamMoreBlock from "@/components/TeamMoreBlock";
import TeamUniformAlerts from "@/components/TeamUniformAlerts";
import { TEAM_ALERTS_LIVE } from "@/lib/teamAlerts";
import { buildTeamMoreLinks } from "@/lib/teamMoreLinks";
import WinterCalendarGrid from "@/components/WinterCalendarGrid";
import TrackerRecordsSection, {
  trackerRecordFaq,
  trackerRecordTeam,
  type TrackerFaqItem,
} from "@/components/TrackerRecordsSection";
import {
  winterTeamByKey,
  winterUniformUsage,
  shortDate,
} from "@/lib/winterTrackerIndex";

// Shared body for /nba-tracker/<team> and /nhl-tracker/<team>. The two routes are
// separate so the URLs read properly; everything below is one implementation.

export default function WinterCalendarPage({
  league,
  teamKey,
}: {
  league: "nba" | "nhl";
  teamKey: string;
}) {
  const entry = winterTeamByKey(league, teamKey)!;
  const usage = winterUniformUsage(entry);
  const home = entry.games.filter((g) => g.home).length;
  const road = entry.games.length - home;
  const logged = entry.games.filter((g) => g.uniform).length;
  const isNba = league === "nba";
  const garment = isNba ? "jersey" : "sweater";
  const first = entry.games[0];
  const last = entry.games[entry.games.length - 1];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const started = today >= first.date;
  const trackerHref = league === "nhl" ? "/stories/nhl-uniform-tracker-2026-27" : null;

  // The NBA publishes 80 of 82; the last two are set by NBA Cup group results.
  const nbaCupNote = isNba
    ? " The NBA publishes dated opponents for 80 of each club's 82 games. The remaining two are scheduled between December 4 and 10 once Emirates NBA Cup group play decides them, and they are added here when the league sets them."
    : "";

  // Win-loss in each jersey worn so far (content/data/<league>-uniform-records-2026-27.json).
  const recordTeam = trackerRecordTeam(league, entry.name);

  const faq: TrackerFaqItem[] = [
    {
      q: `What ${garment} are the ${entry.name} wearing tonight?`,
      a: `Every ${entry.name} game this season is on the calendar above, and we log the ${garment} against each date the morning after it is played. ${logged} of ${entry.games.length} are logged so far.`,
    },
    {
      q: `How many games do the ${entry.name} play in 2026-27?`,
      a: `${entry.games.length} on the published schedule: ${home} at home and ${road} on the road, opening ${shortDate(first.date)} and closing ${shortDate(last.date)}.${nbaCupNote}`,
    },
    {
      q: `Where can I see every ${garment} the ${entry.name} have worn this season?`,
      a: `Right here. This page is the ${entry.name} uniform record for 2026-27, game by game. For which ${garment} is meant for which occasion, the ${entry.nickname} uniform schedule breaks the closet down.`,
    },
    {
      q: `When do the ${entry.name} open the 2026-27 season?`,
      a: `${shortDate(first.date)}, ${first.home ? "at home against" : "on the road against"} the ${first.opponent}.`,
    },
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
              href={`/stories/${league}-uniform-schedule-2026-27`}
              className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70 hover:text-white transition-colors"
            >
              &larr; {league.toUpperCase()} Uniform Schedules
            </Link>
            <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-sm mt-5 mb-1">
              <img src={entry.logo} alt="" className="w-11 h-11 object-contain" />
            </div>
            <h1 className="text-white text-[34px] sm:text-[44px] font-extrabold leading-[1.08] mt-3 mb-2">
              {entry.name} 2026-27 Uniform Calendar
            </h1>
            <p className="text-white/80 text-[15px] max-w-[620px] m-0">
              Every game on the schedule, and the {garment} they wore in it. We log each one the
              morning after it is played.
            </p>

            <div className="flex flex-wrap gap-x-8 gap-y-3 mt-7">
              {[
                ["Games", entry.games.length],
                ["Logged", logged],
                ["At home", home],
                ["On the road", road],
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

        {/* Body + desktop ad rail, same as a story page (components/TrackerRail.tsx). */}
        <TrackerRail slugs={[entry.scheduleSlug, `${league}-uniform-schedule-2026-27`]}>
        <nav className="max-w-[980px] mx-auto px-5 pt-6 flex gap-3 flex-wrap">
          <a
            href={`/stories/${entry.scheduleSlug}`}
            className="flex-1 min-w-[220px] text-center bg-[#0025CC] text-white text-[15px] font-bold px-5 py-3 rounded-xl hover:opacity-90 transition-opacity"
          >
            {entry.nickname}{" "}Uniform Schedule &rarr;
          </a>
          {trackerHref ? (
            <a
              href={trackerHref}
              className="flex-1 min-w-[220px] text-center border-2 border-[#0025CC] text-[#0025CC] text-[15px] font-bold px-5 py-3 rounded-xl hover:bg-[#0025CC]/5 transition-colors"
            >
              What Every Team Wore Last Night &rarr;
            </a>
          ) : (
            <a
              href="#calendar"
              className="flex-1 min-w-[220px] text-center border-2 border-[#0025CC] text-[#0025CC] text-[15px] font-bold px-5 py-3 rounded-xl hover:bg-[#0025CC]/5 transition-colors"
            >
              Jump to the Calendar &darr;
            </a>
          )}
        </nav>

        {logged === 0 && (
          <section className="max-w-[980px] mx-auto px-5 pt-8">
            <div className="rounded-xl border border-black/[0.08] bg-[#f7f9fc] px-5 py-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#5b6474] m-0 mb-1.5">
                Filling in from {shortDate(first.date)}
              </p>
              <p className="text-[14px] text-black/70 leading-relaxed m-0">
                {started
                  ? `No ${entry.nickname} game is confirmed yet. The full fixture list is below and every date gets its ${garment} the morning after the game, once we have seen the game photos.`
                  : `The season has not started, so no ${garment} is logged yet. The full fixture list is below and every date gets its jersey the morning after the game.`}
                {nbaCupNote}
              </p>
            </div>
          </section>
        )}

        {usage.length > 0 && (
          <section className="max-w-[980px] mx-auto px-5 pt-10">
            <h2 className="text-[26px] font-extrabold text-blue-dark mb-1">
              Every {entry.nickname} {isNba ? "Uniform" : "Sweater"} So Far
            </h2>
            <p className="text-[14px] text-gray-medium mb-5">
              {logged} game{logged === 1 ? "" : "s"} confirmed, counted by {garment} at home and on the road.
            </p>
            <div className="flex flex-col gap-2.5">
              {usage.map((u) => (
                <div
                  key={u.uniform}
                  className="flex items-center gap-4 rounded-xl border border-black/[0.08] bg-white px-4 py-3"
                >
                  {u.image ? (
                    <img src={u.image} alt="" aria-hidden className="w-14 h-14 object-contain shrink-0" />
                  ) : u.swatch ? (
                    <span
                      aria-hidden
                      className="w-3 h-10 rounded-full shrink-0 border border-black/10"
                      style={{ background: u.swatch }}
                    />
                  ) : null}
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-bold text-blue-dark leading-tight">{u.uniform}</span>
                    <span className="block text-[12px] text-black/50 leading-tight mt-0.5">
                      {u.home} at home &middot; {u.road} on the road
                    </span>
                  </span>
                  <span className="text-[22px] font-extrabold text-blue-dark leading-none">
                    {u.total}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="calendar" className="max-w-[980px] mx-auto px-5 pt-10 scroll-mt-28">
          <h2 className="text-[26px] font-extrabold text-blue-dark mb-1">
            The {entry.nickname} Calendar, Month by Month
          </h2>
          <p className="text-[14px] text-gray-medium mb-7">
            {entry.games.length} games, {home} at home and {road} on the road.
          </p>

          <WinterCalendarGrid entry={entry} league={league} adSlots />
        </section>

        {recordTeam && <TrackerRecordsSection team={recordTeam} />}

        <div className="max-w-[980px] mx-auto px-5 pt-10">
          {/* Team Alerts replace the general signup here once switched on (lib/teamAlerts.ts). */}
          {TEAM_ALERTS_LIVE ? (
            <TeamUniformAlerts pageTeam={{ id: `${league}:${entry.slug}`, name: entry.name, nickname: entry.nickname }} />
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
          <TeamMoreBlock data={buildTeamMoreLinks(entry.slug, { exclude: [`/${league}-tracker/${entry.key}`] })} />
        </div>

        <section className="max-w-[980px] mx-auto px-5 pt-10">
          <p className="text-[14px] text-black/60 m-0">
            For what each {garment} is for, read the{" "}
            <Link prefetch={false}
              href={`/stories/${entry.scheduleSlug}`}
              className="text-[#0025CC] font-semibold hover:underline"
            >
              {entry.name} 2026-27 uniform schedule
            </Link>
            . Every other club is in the{" "}
            <Link prefetch={false}
              href={`/stories/${league}-uniform-schedule-2026-27`}
              className="text-[#0025CC] font-semibold hover:underline"
            >
              league-wide {league.toUpperCase()} uniform schedule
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
