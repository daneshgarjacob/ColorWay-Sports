import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MvSlot, { slotAfterGroup } from "@/components/MvSlot";
import TeamMoreBlock from "@/components/TeamMoreBlock";
import { RecordBadge, toneOf } from "@/components/UniformRecordBits";
import { buildTeamMoreLinks } from "@/lib/teamMoreLinks";
import { colorWord, fmtRecord, games as gamesOf, leaderboards, possessive, winPct, type RecordTeam } from "@/lib/uniformRecords";
import {
  ARCHIVE_BASE,
  ARCHIVE_SEASON,
  ARCHIVE_THROUGH,
  SITE,
  archiveGames,
  archiveTeams,
  finalLabel,
  fullDate,
  groupByMonth,
  longDate,
  shortDay,
  teamArchive,
  type ArchiveGame,
  type ArchiveLeague,
  type ArchiveSide,
  type MonthGroup,
  type TeamArchiveGame,
} from "@/lib/uniformArchive";

// /nba-uniform-archive/2026-27 and /nhl-jersey-archive/2026-27 (12/7): every game
// of the season with the jersey each team wore and the final, plus one page per
// team. Server markup only, same type scale, cards and blue rules as
// /uniform-records. Jersey photos appear on team pages only, once per jersey:
// the league page uses color swatches so no photo repeats down the page.

const LEAGUE = { nba: "NBA", nhl: "NHL" } as const;
const NOUN = { nba: "Uniform", nhl: "Jersey" } as const;
const TRACKER = {
  nba: { href: "/stories/nba-uniform-tracker-2026-27", label: "NBA Uniform Tracker" },
  nhl: { href: "/stories/nhl-uniform-tracker-2026-27", label: "NHL Uniform Tracker" },
} as const;

const H2 = "text-[28px] sm:text-[32px] leading-tight font-extrabold text-black tracking-tight border-b-4 border-[#0025CC] pb-2 mb-5";
const LINK = "text-[#0025CC] font-semibold hover:underline";

const light = (hex: string) => {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 200;
};

function Swatch({ hex, size = "md" }: { hex: string; size?: "md" | "sm" }) {
  return (
    <span
      aria-hidden
      className={`block flex-shrink-0 rounded-[4px] ${size === "md" ? "w-4 h-5" : "w-3 h-4"}`}
      style={{ background: hex, border: light(hex) ? "1px solid rgba(0,0,0,0.22)" : "1px solid rgba(0,0,0,0.08)" }}
    />
  );
}

/** "White · Association Edition", or the not-confirmed label the trackers use. */
function jerseyText(s: ArchiveSide) {
  if (s.confirmed) return s.edition && s.edition !== s.jersey ? `${s.jersey} · ${s.edition}` : s.jersey;
  return s.edition ? `Expected: ${s.edition} (not confirmed)` : "Jersey not confirmed yet";
}

export const teamHref = (league: ArchiveLeague, t: RecordTeam) => `${ARCHIVE_BASE[league]}/${t.slug}`;

// The league page carries every game of the season (1,200+ by April), so each
// game card is plain tags styled once from its day list below, not a class
// string per element: about a quarter of the markup, same look as the records
// cards. Team names are plain links (no client Link) to keep the RSC payload small.
const DAY_LIST = [
  "grid grid-cols-1 sm:grid-cols-2 gap-2.5 list-none p-0 m-0",
  "[&>li]:rounded-xl [&>li]:border [&>li]:border-black/10 [&>li]:bg-white [&>li]:px-4 [&>li]:py-3",
  "[&_p]:m-0 [&_p]:mb-1 [&_p]:text-[13px] [&_p]:font-black [&_p]:tracking-[0.14em] [&_p]:uppercase [&_p]:text-[#5b6474]",
  "[&_li>div]:flex [&_li>div]:items-center [&_li>div]:gap-3 [&_li>div]:py-1.5",
  "[&_i]:block [&_i]:shrink-0 [&_i]:w-4 [&_i]:h-5 [&_i]:rounded-[4px] [&_i]:border [&_i]:border-black/20",
  "[&_li>div>span]:min-w-0 [&_li>div>span]:flex-1",
  "[&_a]:block [&_a]:text-[18px] [&_a]:font-extrabold [&_a]:text-black [&_a]:leading-tight [&_a:hover]:text-[#0025CC]",
  "[&_small]:block [&_small]:text-[15px] [&_small]:leading-snug [&_small]:mt-0.5 [&_small]:text-[#3c4250]",
  "[&_small.u]:text-[#8a5a00] [&_small.u]:font-semibold",
  "[&_b]:shrink-0 [&_b]:text-[22px] [&_b]:tabular-nums [&_b]:leading-none [&_b]:font-bold [&_b]:text-[#5b6474]",
  "[&_b.w]:font-black [&_b.w]:text-black",
].join(" ");

function SideRow({ league, s, won }: { league: ArchiveLeague; s: ArchiveSide; won: boolean }) {
  return (
    <div>
      <i aria-hidden style={{ background: s.hex }} />
      <span>
        <a href={teamHref(league, s.team)}>{s.team.nickname}</a>
        <small className={s.confirmed ? undefined : "u"}>{jerseyText(s)}</small>
      </span>
      <b className={won ? "w" : undefined}>{s.score ?? ""}</b>
    </div>
  );
}

function GameCard({ league, g }: { league: ArchiveLeague; g: ArchiveGame }) {
  const awayWon = (g.away.score ?? 0) > (g.home.score ?? 0);
  return (
    <li>
      <p>{finalLabel(g)}</p>
      <SideRow league={league} s={g.away} won={awayWon} />
      <SideRow league={league} s={g.home} won={!awayWon} />
    </li>
  );
}

function MonthChips({ months }: { months: { id: string; label: string; count: number }[] }) {
  return (
    <nav aria-label="Months" className="mt-6 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto pb-1">
      {months.map((m) => (
        <a
          key={m.id}
          href={`#${m.id}`}
          className="shrink-0 rounded-full border border-black/15 bg-white px-4 py-2 text-[16px] font-bold text-black hover:border-[#0025CC] hover:text-[#0025CC] transition-colors"
        >
          {m.label}
        </a>
      ))}
    </nav>
  );
}

function TeamPicker({ league, teams }: { league: ArchiveLeague; teams: RecordTeam[] }) {
  return (
    <details className="mt-4 rounded-xl border border-black/10 bg-white">
      <summary className="cursor-pointer select-none px-4 py-3 text-[17px] font-extrabold text-black">
        Filter By Team: Pick A Team&apos;s Full Game Log
      </summary>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 list-none px-4 pb-4 pt-1 m-0">
        {teams.map((t) => (
          <li key={t.slug}>
            <Link prefetch={false} href={teamHref(league, t)} className="block py-1.5 text-[17px] font-semibold text-[#0025CC] hover:underline">
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="mt-12">
      <h2 className="text-[28px] sm:text-[32px] font-extrabold text-black tracking-tight mb-5">Frequently Asked Questions</h2>
      <div className="flex flex-col gap-5">
        {items.map((f) => (
          <div key={f.q}>
            <h3 className="text-[19px] font-bold text-black mb-1.5">{f.q}</h3>
            <p className="text-[18px] text-[#2b303b] leading-relaxed m-0">{f.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const faqLd = (faq: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

// ---------------------------------------------------------------------------
// League page

export function leagueArchiveMeta(league: ArchiveLeague) {
  const L = LEAGUE[league];
  const season = ARCHIVE_SEASON[league];
  const all = archiveGames(league);
  const first = all.at(-1)?.date;
  const title = `${L} ${NOUN[league]} Archive ${season}: What Every Team Wore In Every Game`;
  const description = `Every ${L} game of the ${season} season${first ? ` since ${fullDate(first)}` : ""}: the date, both teams, the ${league === "nhl" ? "sweater" : "jersey"} each wore and the final score, ${all.length} games and counting. Filter by team. From ColorWay Sports' own game logs.`;
  return { title, description, canonical: ARCHIVE_BASE[league] };
}

function leagueFaq(league: ArchiveLeague, all: ArchiveGame[]) {
  const L = LEAGUE[league];
  const season = ARCHIVE_SEASON[league];
  const first = all.at(-1)?.date;
  const last = all[0]?.date;
  const lb = leaderboards(league);
  const worn = lb.mostWorn[0];
  const unconfirmed = all.filter((g) => !g.away.confirmed || !g.home.confirmed).length;
  const out = [
    {
      q: `What did every ${L} team wear in every game this season?`,
      a: `This page lists all ${all.length} ${L} games of the ${season} season${first && last ? `, from ${fullDate(first)} through ${fullDate(last)}` : ""}, newest first. Each game shows both teams, the jersey each wore by color with its official name, and the final score.`,
    },
    {
      q: `How do you know which jersey each ${L} team wore?`,
      a: `We log every game ourselves from game photos and highlights, the same nightly pass behind our ${TRACKER[league].label}. A jersey is listed only after we have seen it.${unconfirmed ? ` ${unconfirmed} ${unconfirmed === 1 ? "game is" : "games are"} still waiting on that check and ${unconfirmed === 1 ? "is" : "are"} marked not confirmed.` : " Every game on this page is confirmed."}`,
    },
    {
      q: `Can I see one ${L} team's games only?`,
      a: `Yes. Pick a team at the top of the page or tap any team name. Each team page lists that team's full game log, the jersey worn in every game and the team's record in each jersey.`,
    },
    ...(worn
      ? [
          {
            q: `Which ${L} jersey has been worn the most this season?`,
            a: `The ${possessive(worn.team.nickname)} ${colorWord(worn.jerseyName)} jersey (${worn.edition}), ${gamesOf(worn)} times through ${fullDate(ARCHIVE_THROUGH[league])}. They are ${fmtRecord(worn)} in it.`,
          },
        ]
      : []),
    {
      q: `How many different jerseys have ${L} teams worn this season?`,
      a: `${lb.comboCount} different team jerseys have been worn in the ${all.length} games logged so far.`,
    },
    ...(league === "nhl"
      ? [
          {
            q: "How are overtime and shootout games marked?",
            a: "Games decided after regulation read Final/OT or Final/SO. On team pages, an overtime or shootout loss is counted as OTL, the way NHL standings count it.",
          },
        ]
      : []),
    {
      q: "How often is this archive updated?",
      a: `After every night of games, when we log the finals and the jerseys. It runs through ${fullDate(ARCHIVE_THROUGH[league])} right now.`,
    },
  ];
  return out;
}

export function LeagueArchivePage({ league }: { league: ArchiveLeague }) {
  const L = LEAGUE[league];
  const season = ARCHIVE_SEASON[league];
  const all = archiveGames(league);
  const teams = archiveTeams(league);
  const months = groupByMonth(all, (g) => g.date);
  const faq = leagueFaq(league, all);
  const first = all.at(-1)?.date;
  const totalDays = months.reduce((n, m) => n + m.days.length, 0);
  let dayIndex = 0;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${L} ${NOUN[league]} Archive ${season}`,
      url: `${SITE}${ARCHIVE_BASE[league]}`,
      hasPart: teams.map((t) => ({ "@type": "WebPage", name: `${t.name} ${NOUN[league]} Archive ${season}`, url: `${SITE}${teamHref(league, t)}` })),
    },
    faqLd(faq),
  ];

  return (
    <>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="max-w-[1000px] mx-auto px-4 sm:px-5 pt-8 pb-14">
        <p className="text-[13px] font-black tracking-[0.18em] uppercase text-[#0025CC]">{`${L} ${season} · From Our Own Game Logs`}</p>
        <h1 className="font-display font-black text-[36px] sm:text-[52px] leading-[1.04] mt-1 tracking-tight">
          {`${L} ${NOUN[league]} Archive ${season}`}
        </h1>
        <div className="mt-4 max-w-[760px] space-y-4 text-[18px] sm:text-[19px] leading-relaxed text-[#2b303b]">
          <p>
            {`What every ${L} team wore in every game this season: ${all.length} games${first ? ` since ${fullDate(first)}` : ""}, newest first, with both ${league === "nhl" ? "sweaters" : "jerseys"} and the final score. We name each jersey by its color, with the official name beside it, and log every game from game photos in our `}
            <Link prefetch={false} href={TRACKER[league].href} className={LINK}>
              {TRACKER[league].label}
            </Link>
            .
          </p>
          <p>
            {`Want one team? Pick it below for its full game log and its record in every jersey. Win-loss records by jersey for the whole league are on our `}
            <Link prefetch={false} href={`/uniform-records#${league}`} className={LINK}>
              {L} uniform records
            </Link>
            {` page.`}
          </p>
        </div>

        <TeamPicker league={league} teams={teams} />
        <MonthChips months={months} />

        {months.map((m) => (
          <section key={m.id} id={m.id} aria-labelledby={`h-${m.id}`} className="mt-12 scroll-mt-28">
            <h2 id={`h-${m.id}`} className={H2}>
              {`${m.label}: ${m.count} ${m.count === 1 ? "Game" : "Games"}`}
            </h2>
            {m.days.map((d) => {
              const i = dayIndex++;
              return (
                <div key={d.date}>
                  <div id={d.date} className="mb-8 scroll-mt-28">
                    <h3 className="text-[21px] sm:text-[23px] font-extrabold text-black mb-3">
                      {longDate(d.date)}
                      <span className="ml-2 text-[16px] font-bold text-[#5b6474]">{`${d.games.length} ${d.games.length === 1 ? "game" : "games"}`}</span>
                    </h3>
                    <ul className={DAY_LIST}>
                      {d.games.map((g) => (
                        <GameCard key={g.id} league={league} g={g} />
                      ))}
                    </ul>
                  </div>
                  {slotAfterGroup(i, totalDays, 2)}
                </div>
              );
            })}
          </section>
        ))}

        <section id="teams" aria-labelledby="h-teams" className="mt-12 scroll-mt-28">
          <h2 id="h-teams" className={H2}>
            {`Every ${L} Team's Game Log`}
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 list-none p-0 m-0">
            {teams.map((t) => (
              <li key={t.slug}>
                <Link
                  prefetch={false}
                  href={teamHref(league, t)}
                  className="group flex items-center gap-3.5 rounded-xl border border-black/10 bg-white px-4 py-3.5 no-underline hover:border-[#0025CC] transition-colors"
                >
                  {t.logo && (
                    // eslint-disable-next-line @next/next/no-img-element -- public/ images are served raw site-wide
                    <img src={t.logo} alt="" width={40} height={40} loading="lazy" decoding="async" className="w-10 h-10 object-contain flex-shrink-0" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[18px] font-extrabold text-black leading-tight group-hover:text-[#0025CC]">{t.name}</span>
                    <span className="block text-[16px] text-[#3c4250] mt-0.5">
                      {`${t.combos.length} ${t.combos.length === 1 ? "jersey" : "jerseys"} · ${t.gamesCounted} games · ${fmtRecord(t)}`}
                    </span>
                  </span>
                  <span aria-hidden className="text-[#0025CC] font-bold text-xl">&rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <MvSlot className="my-10" />

        <Faq items={faq} />
        <p className="text-[16px] text-[#5b6474] mt-8">
          {`Scores are finals${league === "nhl" ? " from ESPN, regular season only" : ""}. A jersey marked not confirmed is one we have not yet seen in game photos; it shows what was announced for that game and updates once we check it.`}
        </p>
      </main>
      <Footer />
    </>
  );
}

// ---------------------------------------------------------------------------
// Team page

export function teamArchiveMeta(league: ArchiveLeague, slug: string) {
  const a = teamArchive(league, slug);
  if (!a) return null;
  const { team: t, games } = a;
  const season = ARCHIVE_SEASON[league];
  const title = `${t.name} ${NOUN[league]} Archive ${season}: Every ${league === "nhl" ? "Sweater" : "Jersey"} Worn, Game By Game`;
  const description = `What the ${t.nickname} wore in all ${games.length} games of the ${LEAGUE[league]} ${season} season: the jersey, the opponent's jersey and the final score in every game, plus their record in each of the ${t.combos.length} jerseys worn.`;
  return { title, description, canonical: teamHref(league, t), name: t.name };
}

function teamFaq(league: ArchiveLeague, t: RecordTeam, list: TeamArchiveGame[]) {
  const nick = t.nickname;
  const pos = possessive(nick);
  const season = ARCHIVE_SEASON[league];
  const last = list[0];
  const most = t.combos[0];
  const best = [...t.combos].filter((c) => gamesOf(c) >= 2).sort((a, b) => winPct(b) - winPct(a) || gamesOf(b) - gamesOf(a))[0];
  const res = (g: TeamArchiveGame) => `${g.result === "OTL" ? "lost" : g.result === "W" ? "won" : "lost"} ${g.us.score}-${g.them.score}${g.game.extra ? ` in ${g.game.extra === "SO" ? "a shootout" : "overtime"}` : ""}`;
  const out: { q: string; a: string }[] = [];
  if (last) {
    out.push({
      q: `What jersey did the ${nick} wear in their last game?`,
      a: last.us.confirmed
        ? `On ${longDate(last.game.date)}, ${last.home ? "at home against" : "on the road at"} the ${last.them.team.nickname}, the ${nick} wore the ${colorWord(last.us.jersey)} jersey (${last.us.edition}) and ${res(last)}.`
        : `On ${longDate(last.game.date)} against the ${last.them.team.nickname}, the ${nick} ${res(last)}. We have not confirmed their jersey from game photos yet.`,
    });
  }
  out.push({
    q: `How many different jerseys have the ${nick} worn in ${season}?`,
    a: `${t.combos.length}: ${t.combos.map((c) => `${colorWord(c.jerseyName)} (${c.edition}, ${gamesOf(c)} ${gamesOf(c) === 1 ? "game" : "games"})`).join(", ")}.`,
  });
  if (most) {
    out.push({
      q: `What jersey do the ${nick} wear the most?`,
      a: `The ${colorWord(most.jerseyName)} jersey (${most.edition}), in ${gamesOf(most)} of their ${t.gamesCounted} logged games. They are ${fmtRecord(most)} in it.`,
    });
  }
  if (best) {
    out.push({
      q: `Which jersey have the ${nick} played best in?`,
      a: `Among jerseys worn at least twice, the ${colorWord(best.jerseyName)} jersey (${best.edition}): ${fmtRecord(best)}${league === "nhl" ? " (W-L-OTL)" : ""}.`,
    });
  }
  out.push({
    q: `Where does the ${pos} game-by-game jersey log come from?`,
    a: `From our own nightly logs: we check every game's jerseys against game photos and pair each game with its final score${league === "nhl" ? " from ESPN" : ""}. This page updates after every night of games.`,
  });
  return out;
}

function TeamGameRow({ g }: { g: TeamArchiveGame }) {
  const color = g.result === "W" ? "#0025CC" : "#b42318";
  return (
    <li className="py-3">
      <div className="flex items-baseline gap-3 text-[17px]">
        <span className="flex-shrink-0 w-[92px] sm:w-[110px] text-[#5b6474] font-semibold tabular-nums whitespace-nowrap">
          {shortDay(g.game.date)}
        </span>
        <span className="min-w-0 flex-1 font-bold text-black">{`${g.home ? "vs" : "at"} ${g.them.team.nickname}`}</span>
        <span className="flex-shrink-0 font-extrabold tabular-nums whitespace-nowrap" style={{ color }}>
          {`${g.result} ${g.us.score}-${g.them.score}${g.game.extra ? ` ${g.game.extra}` : ""}`}
        </span>
      </div>
      <div className="mt-1.5 sm:pl-[122px] flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-1">
        <span className="flex items-center gap-2 text-[16px] text-[#2b303b]">
          <Swatch hex={g.us.hex} size="sm" />
          <span className={g.us.confirmed ? "" : "text-[#8a5a00] font-semibold"}>{jerseyText(g.us)}</span>
        </span>
        <span className="flex items-center gap-2 text-[15px] text-[#5b6474]">
          <Swatch hex={g.them.hex} size="sm" />
          <span>{`${g.them.team.nickname}: ${jerseyText(g.them)}`}</span>
        </span>
      </div>
    </li>
  );
}

export function TeamArchivePage({ league, slug }: { league: ArchiveLeague; slug: string }) {
  const a = teamArchive(league, slug)!;
  const { team: t, games: list } = a;
  const L = LEAGUE[league];
  const season = ARCHIVE_SEASON[league];
  const months: MonthGroup<TeamArchiveGame>[] = groupByMonth(list, (g) => g.game.date);
  const faq = teamFaq(league, t, list);
  const overall = { w: t.w, l: t.l, t: t.t, otl: t.otl };
  const unconfirmed = list.filter((g) => !g.us.confirmed).length;

  return (
    <>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd(faq)) }} />
      <main className="pb-16">
        <section className="px-4 sm:px-5 pt-10 pb-9" style={{ background: `linear-gradient(135deg, ${t.color} 0%, ${t.color}dd 100%)` }}>
          <div className="max-w-[980px] mx-auto">
            <Link prefetch={false} href={ARCHIVE_BASE[league]} className="text-[14px] font-bold uppercase tracking-[0.14em] text-white/80 hover:text-white">
              &larr; {`${L} ${NOUN[league]} Archive ${season}`}
            </Link>
            {t.logo && (
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-sm mt-5">
                {/* eslint-disable-next-line @next/next/no-img-element -- public/ images are served raw site-wide */}
                <img src={t.logo} alt="" width={44} height={44} className="w-11 h-11 object-contain" />
              </div>
            )}
            <h1 className="text-white font-display font-black text-[34px] sm:text-[46px] leading-[1.06] mt-4 mb-3 tracking-tight">
              {`${t.name} ${NOUN[league]} Archive ${season}`}
            </h1>
            <p className="text-white/90 text-[18px] sm:text-[19px] leading-relaxed max-w-[680px] m-0">
              {`Every game the ${t.nickname} have played this season, newest first: the jersey they wore, the jersey their opponent wore and the final score. Logged from game photos in our ${TRACKER[league].label}.`}
            </p>
            <div className="flex flex-wrap gap-x-9 gap-y-4 mt-7">
              {[
                [league === "nhl" ? "Record (W-L-OTL)" : "Record", fmtRecord(overall)],
                ["Games", String(list.length)],
                ["Jerseys Worn", String(t.combos.length)],
              ].map(([label, value]) => (
                <div key={label}>
                  <div className="text-white text-[30px] font-extrabold leading-none tabular-nums">{value}</div>
                  <div className="text-white/75 text-[13px] font-bold uppercase tracking-[0.12em] mt-1.5">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="max-w-[980px] mx-auto px-4 sm:px-5">
          <section id="jerseys" className="mt-8 scroll-mt-28">
            <h2 className={H2}>{`${possessive(t.nickname)} Record In Every Jersey`}</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 list-none p-0 m-0">
              {t.combos.map((c) => (
                <li key={c.id}>
                  <Link
                    prefetch={false}
                    href={`/uniform-records/${t.slug}#${c.id}`}
                    className="group flex items-center gap-3.5 rounded-xl border border-black/10 bg-white px-3.5 py-3 no-underline hover:border-[#0025CC] transition-colors"
                  >
                    {c.img ? (
                      <span className="w-[60px] h-[70px] flex-shrink-0 rounded-lg bg-[#f3f5fa] flex items-center justify-center overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element -- public/ images are served raw site-wide */}
                        <img src={c.img} alt={`${t.name} ${c.jerseyName} jersey`} loading="lazy" decoding="async" className="max-w-[92%] max-h-[92%] object-contain" />
                      </span>
                    ) : (
                      <span className="w-[60px] h-[70px] flex-shrink-0 rounded-lg bg-[#f3f5fa] flex items-center justify-center">
                        <Swatch hex={c.hexes[1]} />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[18px] font-extrabold text-black leading-tight group-hover:text-[#0025CC]">{`${c.jerseyName} Jersey`}</span>
                      <span className="block text-[15px] text-[#3c4250] mt-0.5">{`${c.edition} · ${gamesOf(c)} ${gamesOf(c) === 1 ? "game" : "games"}`}</span>
                    </span>
                    <RecordBadge text={fmtRecord(c)} tone={toneOf(c)} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <MvSlot className="my-10" />

          <section id="games" className="scroll-mt-28">
            <h2 className={H2}>{`${possessive(t.nickname)} Game-By-Game Jersey Log`}</h2>
            {unconfirmed > 0 && (
              <p className="text-[17px] text-[#3c4250] mb-4">{`${unconfirmed} ${unconfirmed === 1 ? "game is" : "games are"} marked not confirmed: we have the final but have not yet checked the jersey in game photos.`}</p>
            )}
            {months.map((m, i) => (
              <div key={m.id}>
                <div id={m.id} className="scroll-mt-28 mb-8">
                  <h3 className="text-[21px] sm:text-[23px] font-extrabold text-black mb-1">
                    {m.label}
                    <span className="ml-2 text-[16px] font-bold text-[#5b6474]">{`${m.count} ${m.count === 1 ? "game" : "games"}`}</span>
                  </h3>
                  <ul className="flex flex-col divide-y divide-black/[0.07] list-none p-0 m-0 border-t border-black/[0.07]">
                    {m.days.flatMap((d) => d.games).map((g) => (
                      <TeamGameRow key={g.game.id} g={g} />
                    ))}
                  </ul>
                </div>
                {i < months.length - 1 && <MvSlot className="mb-8" />}
              </div>
            ))}
          </section>

          <nav className="flex gap-3 flex-wrap mt-4">
            <Link
              prefetch={false}
              href={`/uniform-records/${t.slug}`}
              className="flex-1 min-w-[240px] text-center bg-[#0025CC] text-white text-[17px] font-bold px-5 py-3.5 rounded-xl hover:opacity-90"
            >
              {`${t.nickname} Record In Every Jersey`} &rarr;
            </Link>
            {t.scheduleSlug && (
              <Link
                prefetch={false}
                href={`/stories/${t.scheduleSlug}`}
                className="flex-1 min-w-[240px] text-center border-2 border-[#0025CC] text-[#0025CC] text-[17px] font-bold px-5 py-3.5 rounded-xl hover:bg-[#0025CC]/5"
              >
                {`${t.nickname} ${season} Uniform Schedule`} &rarr;
              </Link>
            )}
          </nav>

          <Faq items={faq} />

          <TeamMoreBlock data={buildTeamMoreLinks(t.slug, { exclude: [teamHref(league, t)] })} />
        </div>
      </main>
      <Footer />
    </>
  );
}
