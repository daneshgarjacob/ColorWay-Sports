import nbaWornFile from "@/scripts/data/nba-worn-2026-27.json";
import nhlLogFile from "@/scripts/data/nhl-game-log-2026-27.json";
import nhlScoresFile from "@/content/data/nhl-scores-2026-27.json";
import {
  allRecordTeams,
  fmtRecord,
  games as gamesOf,
  NBA_RECORDS_SEASON,
  NBA_RECORDS_THROUGH,
  NHL_RECORDS_SEASON,
  NHL_RECORDS_THROUGH,
  type RecordTeam,
} from "@/lib/uniformRecords";

// Game-by-game uniform archive (12/7): every NBA and NHL game of the season, both
// teams, the jersey each wore and the final. Built from the same records files
// the nightly pass rebuilds (scripts/build-uniform-records.mjs reads
// scripts/data/nba-worn-2026-27.json and scripts/data/nhl-game-log-2026-27.json),
// so the archive grows with no extra nightly step. A record team-game is one
// side of one game; the two sides are joined here into one row per game.
//
// Games the records file lists as played but not yet logged ("missing") still
// show, with the final from the raw log (NBA) or the cached ESPN finals (NHL),
// and their jersey marked as not confirmed. Nothing here invents a jersey.

export type ArchiveLeague = "nba" | "nhl";

export interface ArchiveSide {
  team: RecordTeam;
  score: number | null;
  /** Color name, e.g. "White", "Black Statement". Empty when not confirmed. */
  jersey: string;
  /** Official name, e.g. "Association Edition", "Hometown Remix". */
  edition: string;
  hex: string;
  img: string | null;
  /** Combo id on /uniform-records/<team>, for the jersey link. */
  comboId: string | null;
  confirmed: boolean;
}

export interface ArchiveGame {
  id: string;
  date: string;
  away: ArchiveSide;
  home: ArchiveSide;
  /** "OT", "SO", "2OT"-style is folded to "OT". */
  extra: "OT" | "SO" | null;
}

export const ARCHIVE_SEASON = { nba: NBA_RECORDS_SEASON, nhl: NHL_RECORDS_SEASON } as const;
export const ARCHIVE_THROUGH = { nba: NBA_RECORDS_THROUGH, nhl: NHL_RECORDS_THROUGH } as const;

/** Base path per league. The season sits in the path so next season gets its own permanent page. */
export const ARCHIVE_BASE = { nba: "/nba-uniform-archive/2026-27", nhl: "/nhl-jersey-archive/2026-27" } as const;
export const SITE = "https://www.colorwaysports.com";

const NBA_TRI: Record<string, string> = {
  "Atlanta Hawks": "ATL", "Boston Celtics": "BOS", "Brooklyn Nets": "BKN", "Charlotte Hornets": "CHA",
  "Chicago Bulls": "CHI", "Cleveland Cavaliers": "CLE", "Dallas Mavericks": "DAL", "Denver Nuggets": "DEN",
  "Detroit Pistons": "DET", "Golden State Warriors": "GSW", "Houston Rockets": "HOU", "Indiana Pacers": "IND",
  "LA Clippers": "LAC", "Los Angeles Lakers": "LAL", "Memphis Grizzlies": "MEM", "Miami Heat": "MIA",
  "Milwaukee Bucks": "MIL", "Minnesota Timberwolves": "MIN", "New Orleans Pelicans": "NOP", "New York Knicks": "NYK",
  "Oklahoma City Thunder": "OKC", "Orlando Magic": "ORL", "Philadelphia 76ers": "PHI", "Phoenix Suns": "PHX",
  "Portland Trail Blazers": "POR", "Sacramento Kings": "SAC", "San Antonio Spurs": "SAS", "Toronto Raptors": "TOR",
  "Utah Jazz": "UTA", "Washington Wizards": "WAS",
};

type RawSide = { call?: string };
const NBA_LOG = (nbaWornFile as unknown as {
  games: Record<string, { score?: { away: number; home: number }; ot?: boolean; away?: RawSide; home?: RawSide }>;
}).games;
const NHL_LOG = (nhlLogFile as unknown as { games: Record<string, { away?: RawSide; home?: RawSide }> }).games;
type NhlEvent = { date: string; away: string; home: string; awayScore: number; homeScore: number; final: boolean; seasonType: number | null; extra: string | null };
const NHL_EVENTS = Object.values((nhlScoresFile as unknown as { dates: Record<string, NhlEvent[]> }).dates).flat();

const triOf = (t: RecordTeam) =>
  t.league === "nhl" ? ((t as RecordTeam & { tri?: string }).tri ?? "") : (NBA_TRI[t.name] ?? "");

const memo: Partial<Record<ArchiveLeague, ArchiveGame[]>> = {};

/** Every game of the league's season, newest first (then by home team name). */
export function archiveGames(league: ArchiveLeague): ArchiveGame[] {
  const hit = memo[league];
  if (hit) return hit;
  const teams = allRecordTeams(league);
  const byName = new Map(teams.map((t) => [t.name, t]));
  const rows = new Map<string, Partial<ArchiveGame> & { date: string; awayName: string; homeName: string }>();
  const keyOf = (date: string, away: string, home: string) => `${date}|${away}@${home}`;

  for (const team of teams) {
    for (const c of team.combos) {
      for (const g of c.games) {
        const away = g.home ? g.opponent : team.name;
        const home = g.home ? team.name : g.opponent;
        const k = keyOf(g.date, away, home);
        const row = rows.get(k) ?? { date: g.date, awayName: away, homeName: home };
        const side: ArchiveSide = {
          team,
          score: g.teamScore,
          jersey: c.jerseyName,
          edition: c.edition ?? "",
          hex: c.hexes[1],
          img: c.img,
          comboId: c.id,
          confirmed: true,
        };
        if (g.home) row.home = side;
        else row.away = side;
        row.extra = g.ot === true ? "OT" : g.ot === "OT" || g.ot === "SO" ? g.ot : null;
        rows.set(k, row);
      }
    }
  }

  // Played but not logged yet: show the final with the jersey marked unconfirmed.
  for (const team of teams) {
    for (const m of team.missing) {
      const away = m.home ? m.opponent : team.name;
      const home = m.home ? team.name : m.opponent;
      const k = keyOf(m.date, away, home);
      const row = rows.get(k) ?? { date: m.date, awayName: away, homeName: home };
      rows.set(k, row);
    }
  }

  const out: ArchiveGame[] = [];
  for (const [k, row] of rows) {
    const awayTeam = byName.get(row.awayName);
    const homeTeam = byName.get(row.homeName);
    if (!awayTeam || !homeTeam) continue;
    let extra = row.extra ?? null;
    let away = row.away;
    let home = row.home;
    if (!away || !home) {
      const final = rawFinal(league, row.date, triOf(awayTeam), triOf(homeTeam));
      // Not final anywhere we can read: not played yet, so not archived.
      if (!final) continue;
      extra = extra ?? final.extra;
      away ??= unconfirmed(awayTeam, final.away, final.awayCall);
      home ??= unconfirmed(homeTeam, final.home, final.homeCall);
    }
    out.push({ id: k, date: row.date, away, home, extra });
  }
  out.sort((a, b) => b.date.localeCompare(a.date) || a.home.team.name.localeCompare(b.home.team.name));
  return (memo[league] = out);
}

function unconfirmed(team: RecordTeam, score: number, call: string | undefined): ArchiveSide {
  return { team, score, jersey: "", edition: call ?? "", hex: "#d4d8e0", img: null, comboId: null, confirmed: false };
}

function rawFinal(league: ArchiveLeague, date: string, awayTri: string, homeTri: string) {
  if (league === "nba") {
    const k = `${date} ${awayTri}@${homeTri}`;
    const r = NBA_LOG[k];
    if (!r?.score) return null;
    return { away: r.score.away, home: r.score.home, extra: r.ot ? ("OT" as const) : null, awayCall: r.away?.call, homeCall: r.home?.call };
  }
  const e = NHL_EVENTS.find((g) => g.date === date && g.away === awayTri && g.home === homeTri && g.final && g.seasonType === 2);
  if (!e) return null;
  const log = NHL_LOG[`${date} ${awayTri}@${homeTri}`];
  return {
    away: e.awayScore,
    home: e.homeScore,
    extra: e.extra === "SO" ? ("SO" as const) : e.extra ? ("OT" as const) : null,
    awayCall: log?.away?.call,
    homeCall: log?.home?.call,
  };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Saturday, December 6" — parsed as a plain date so it never shifts by a timezone. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${DAYS[dt.getUTCDay()]}, ${MONTHS[m - 1]} ${d}`;
}
/** "Sat, Dec 6" */
export function shortDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${DAYS[dt.getUTCDay()].slice(0, 3)}, ${MONTHS[m - 1].slice(0, 3)} ${d}`;
}
/** "Dec 6, 2026" */
export function fullDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}, ${y}`;
}

export interface MonthGroup<T> {
  /** "december-2026" */
  id: string;
  /** "December 2026" */
  label: string;
  days: { date: string; games: T[] }[];
  count: number;
}

/** Newest month first, newest day first. `dateOf` reads each item's ISO date. */
export function groupByMonth<T>(items: T[], dateOf: (x: T) => string): MonthGroup<T>[] {
  const months = new Map<string, MonthGroup<T>>();
  for (const it of items) {
    const date = dateOf(it);
    const [y, m] = date.split("-").map(Number);
    const label = `${MONTHS[m - 1]} ${y}`;
    const id = label.toLowerCase().replace(" ", "-");
    const g = months.get(id) ?? { id, label, days: [], count: 0 };
    let day = g.days.find((d) => d.date === date);
    if (!day) {
      day = { date, games: [] };
      g.days.push(day);
    }
    day.games.push(it);
    g.count += 1;
    months.set(id, g);
  }
  const out = [...months.values()];
  for (const m of out) m.days.sort((a, b) => b.date.localeCompare(a.date));
  return out.sort((a, b) => b.days[0].date.localeCompare(a.days[0].date));
}

/** One team's games, newest first, from that team's side. */
export function teamArchive(league: ArchiveLeague, slug: string) {
  const team = allRecordTeams(league).find((t) => t.slug === slug);
  if (!team) return null;
  const list = archiveGames(league)
    .filter((g) => g.away.team.slug === slug || g.home.team.slug === slug)
    .map((g) => {
      const home = g.home.team.slug === slug;
      const us = home ? g.home : g.away;
      const them = home ? g.away : g.home;
      const won = (us.score ?? 0) > (them.score ?? 0);
      const result: "W" | "L" | "OTL" = won ? "W" : league === "nhl" && g.extra ? "OTL" : "L";
      return { game: g, home, us, them, result };
    });
  return { team, games: list };
}

export type TeamArchiveGame = NonNullable<ReturnType<typeof teamArchive>>["games"][number];

export const archiveTeams = (league: ArchiveLeague) => allRecordTeams(league);

/** "Final", "Final/OT", "Final/SO". Never "Live": every archived game is over. */
export const finalLabel = (g: ArchiveGame) => (g.extra ? `Final/${g.extra}` : "Final");

export { fmtRecord, gamesOf };
