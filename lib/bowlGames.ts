import data from "@/content/data/bowl-games-2026-27.json";
import { cfbTeamById, cfbLookTile, monogram, type CfbTeam } from "./cfbTeams";

// The 2026-27 bowl and College Football Playoff season, from ONE data file
// (content/data/bowl-games-2026-27.json). Every page that shows a bowl game
// (/bowl-games, /bowl-games/<slug>, the college section of /weekend) reads it
// through here, so filling a team slot in the file fills it everywhere.

export type BowlRound = "bowl" | "cfp-first-round" | "cfp-quarterfinal" | "cfp-semifinal" | "cfp-championship";
export type LookStatus = "Confirmed" | "Expected" | "Worn";

export type BowlTeamRaw = {
  id: string;
  name?: string;
  seed?: number;
  look?: string;
  status?: LookStatus;
  note?: string;
};

export type BowlGameRaw = {
  slug: string;
  name: string;
  fullName?: string;
  round: BowlRound;
  date: string | null;
  kickoff: string | null;
  timeNote?: string;
  tv: string | null;
  stadium: string;
  city: string;
  note?: string;
  away: BowlTeamRaw | null;
  home: BowlTeamRaw | null;
  final?: { away: number; home: number };
};

export type BowlSide = {
  raw: BowlTeamRaw;
  team?: CfbTeam;
  /** Short school name. */
  name: string;
  logo?: string;
  mono: string;
  href?: string;
  look?: string;
  status?: LookStatus;
  /** Tile for the projected/confirmed look, when we have one in that colour. */
  tile?: string;
};

export type BowlGame = BowlGameRaw & {
  awaySide: BowlSide | null;
  homeSide: BowlSide | null;
  isCfp: boolean;
  /** Both teams set: the game page is indexed and in the sitemap. */
  indexable: boolean;
  roundLabel: string;
};

const FILE = data as unknown as { season: string; checked: string; teamsSetDate: string; games: BowlGameRaw[] };

export const BOWL_SEASON = FILE.season;
export const BOWL_TEAMS_SET = FILE.teamsSetDate;
export const BOWL_CHECKED = FILE.checked;

export const ROUND_LABEL: Record<BowlRound, string> = {
  bowl: "Bowl",
  "cfp-first-round": "CFP First Round",
  "cfp-quarterfinal": "CFP Quarterfinal",
  "cfp-semifinal": "CFP Semifinal",
  "cfp-championship": "CFP National Championship",
};

function side(raw: BowlTeamRaw | null): BowlSide | null {
  if (!raw || !raw.id) return null;
  const team = cfbTeamById(raw.id);
  const name = raw.name ?? team?.school ?? raw.id;
  return {
    raw,
    team,
    name,
    logo: team?.logo,
    mono: monogram(name),
    href: team?.schedule,
    look: raw.look,
    status: raw.look ? raw.status ?? "Expected" : undefined,
    tile: raw.look ? cfbLookTile(team, raw.look) : undefined,
  };
}

/** Sort key: dated games by kickoff (untimed at the end of their day), undated last. */
function sortKey(g: BowlGameRaw): number {
  if (!g.date) return Number.MAX_SAFE_INTEGER;
  if (g.kickoff) return Date.parse(g.kickoff);
  return Date.parse(`${g.date}T23:59:00-05:00`);
}

let cache: BowlGame[] | null = null;

export function getBowlGames(): BowlGame[] {
  if (cache) return cache;
  cache = [...FILE.games]
    .sort((a, b) => sortKey(a) - sortKey(b))
    .map((g) => {
      const awaySide = side(g.away);
      const homeSide = side(g.home);
      return {
        ...g,
        awaySide,
        homeSide,
        isCfp: g.round !== "bowl",
        indexable: Boolean(awaySide && homeSide),
        roundLabel: ROUND_LABEL[g.round],
      };
    });
  return cache;
}

export function getBowlGame(slug: string): BowlGame | undefined {
  return getBowlGames().find((g) => g.slug === slug);
}

const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Saturday, December 12" from "2026-12-12" (never shifts by timezone). */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${MON[m - 1]} ${d}`;
}

/** "Sat, Dec 12". */
export function shortDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()].slice(0, 3)}, ${MON[m - 1].slice(0, 3)} ${d}`;
}

/** "Noon ET", "7:30 PM ET", or the data's own note when the time is not set. */
export function kickoffLabel(g: Pick<BowlGameRaw, "kickoff" | "timeNote">): string {
  if (!g.kickoff) return g.timeNote ?? "Time to be set";
  const t = new Date(g.kickoff).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
  if (t === "12:00 PM") return "Noon ET";
  return `${t.replace(":00 ", " ")} ET`;
}

/** "Sat, Dec 12 · Noon ET · ABC" */
export function whenLine(g: BowlGame): string {
  const parts = [g.date ? shortDay(g.date) : "Date to be set", g.kickoff ? kickoffLabel(g) : g.timeNote, g.tv].filter(Boolean);
  return [...new Set(parts)].join(" · ");
}

/** Games whose date falls in [from, to] (ISO dates, inclusive). */
export function bowlGamesBetween(from: string, to: string): BowlGame[] {
  return getBowlGames().filter((g) => g.date && g.date >= from && g.date <= to);
}

/** "Texas vs. Georgia" / "TBD vs. TBD"; CFP first round is a home game, so "at". */
export function matchupTitle(g: BowlGame): string {
  const a = g.awaySide?.name ?? "TBD";
  const h = g.homeSide?.name ?? "TBD";
  return g.round === "cfp-first-round" ? `${a} at ${h}` : `${a} vs. ${h}`;
}
