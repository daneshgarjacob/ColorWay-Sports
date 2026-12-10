// Two additions to the NFL / NBA / NHL team schedule posts (Jake approved 12/2):
//
// 1. "Record in this uniform": the club's win-loss in every jersey it has worn
//    this season, plus its record in the jersey it wears next. Everything comes
//    from the /uniform-records data files (content/data/*uniform-records*.json,
//    built from our own game logs by scripts/build-uniform-records.mjs). Nothing
//    is typed by hand; a team or jersey with no data renders nothing.
//
// 2. "This Week": a compact strip under the next-game box. NFL: the club's game
//    this week, the week's uniform guide, and up to three other special uniforms
//    around the league. NBA / NHL: the club's games in the next seven days plus
//    the league tracker and the club's record story when one exists.
//
// The NFL week is the same one the homepage week band and the schedule hub use
// (nflCurrentWeek via buildNflWeekSlate), and the guide link is the same slug
// pattern the homepage band links to (nfl-week-<n>-uniforms-2026), shown only
// when that post exists.

import {
  allRecordTeams,
  colorWord,
  fmtRecord,
  games as gamesOf,
  jerseySplits,
  possessive,
  NBA_RECORDS_THROUGH,
  NHL_RECORDS_THROUGH,
  RECORDS_THROUGH_WEEK,
  type RecordCombo,
  type RecordLeague,
  type RecordTeam,
} from "@/lib/uniformRecords";
import { buildNflWeekSlate, type SlateSide } from "@/lib/nflWeekSlate";
import { isWhiteJersey, isAlternate } from "@/lib/nflWeek";
import type { NflTeamEntry } from "@/lib/nflTrackerTeamIndex";
import { nhlTeams, type WinterTeamEntry } from "@/lib/winterTrackerIndex";
import { getAllPosts } from "@/lib/posts";
import { mlbEtToday } from "@/lib/mlbConfirmed";
import { NBA_TILE_COLORS } from "@/lib/nbaTileColors";

/* --------------------------------------------------------------- shared -- */

export type Tone = "win" | "loss" | "even";

export interface UniformRecordRow {
  /** Color first: "Black", "Royal Blue Throwback", "Red" */
  name: string;
  /** Secondary label: "Icon Edition", "Hometown Remix". */
  sub?: string;
  hex: string;
  record: string;
  games: number;
  tone: Tone;
}

export interface UniformRecordCard {
  team: string;
  nickname: string;
  /** "Through Week 12" / "Through Dec 1" */
  through: string;
  overall: string;
  rows: UniformRecordRow[];
  href: string;
  /** "jersey" / "sweater" */
  noun: string;
}

/** The next game's record line. */
export interface NextRecord {
  /** "5-1 in the black jersey this season" (short: it sits above the article). */
  text: string;
  href: string;
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortIso = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${MON[m - 1]} ${d}`;
};

const COLOR_RE =
  /\b(white|black|silver|gray|grey|gold|red|blue|navy|green|orange|purple|brown|teal|aqua|royal|yellow|burgundy|pewter|scarlet|cream|sand|anthracite|alabaster|wine|tan|coral|powder)\b/i;

/** NFL record files name some jerseys without a color ("Color Rush",
 * "1960s Classic Throwback"); the jersey's base color goes in front. */
function nflJerseyLabel(c: Pick<RecordCombo, "jersey" | "jerseyName">, teamName?: string): string {
  const alias = teamName ? aliasFor(teamName, c.jerseyName)?.display : undefined;
  if (alias) return alias;
  if (COLOR_RE.test(c.jerseyName) || !c.jersey) return c.jerseyName;
  // "Cardinal" is its own color: no "Cardinal Cardinal".
  if (c.jerseyName.toLowerCase().includes(c.jersey.replace(/\s*\d{4}s?$/, "").toLowerCase())) return c.jerseyName;
  return `${c.jersey.replace(/\s*\d{4}s?$/, "")} ${c.jerseyName}`;
}

/**
 * Schedule-grid names that differ from the game-log name for the SAME jersey
 * (each checked week by week: the schedule post's label for a game and the
 * records file's jersey for that game agree). `display` is shown wherever the
 * jersey is named, carrying both names because fans search both. Leave a pair
 * out unless it is certainly one jersey. (Bills Cold Front, Texans HOUSTON/US and
 * Titans Blue get their own record names in scripts/build-uniform-records.mjs.)
 */
const NFL_ALIASES: Record<string, { record: string; schedule: string[]; display?: string }[]> = {
  "Baltimore Ravens": [{ record: "Black", schedule: ["Darkness Falls"], display: "Black Darkness Falls" }],
  "Buffalo Bills": [{ record: "Royal", schedule: ["Blue", "Blue Primary"] }],
  "Dallas Cowboys": [
    { record: "Arctic White Color Rush", schedule: ["Arctic White"] },
    { record: "1960s Classic Throwback", schedule: ["Thanksgiving Classic"], display: "Navy 1960s Thanksgiving Classic" },
  ],
  "Denver Broncos": [{ record: "Summit White", schedule: ["All White"] }],
  "Indianapolis Colts": [
    { record: "Royal", schedule: ["Blue"] },
    { record: "Rivalries Anthracite", schedule: ["Anvil Strike"], display: "Anthracite Anvil Strike Rivalries" },
  ],
  "Jacksonville Jaguars": [
    { record: "Prowler Teal Throwback", schedule: ["Throwback Teal"] },
    { record: "Bold City Alabaster", schedule: ["Rivalries"], display: "Bold City Alabaster Rivalries" },
  ],
  "Los Angeles Rams": [{ record: "Gold", schedule: ["Classic Sol"], display: "Gold Classic Sol" }],
  "New Orleans Saints": [{ record: "White Alternate", schedule: ["White Alt"] }],
  "New York Giants": [{ record: "Royal", schedule: ["Blue"] }],
  "San Francisco 49ers": [
    { record: "Red", schedule: ["Scarlet"], display: "Scarlet Red" },
    { record: "1994 Red Throwback", schedule: ["Red 1994 Throwback"] },
  ],
  "Seattle Seahawks": [{ record: "College Navy", schedule: ["All Navy"] }],
  "Washington Commanders": [{ record: "Black", schedule: ["Hail Raiser"], display: "Black Hail Raiser" }],
};

const aliasFor = (teamName: string, recordName: string) =>
  NFL_ALIASES[teamName]?.find((a) => a.record === recordName);

function recordTeam(league: RecordLeague, name: string): RecordTeam | undefined {
  return allRecordTeams(league).find((t) => t.name === name && t.combos.length > 0);
}

const toneOfRecord = (r: { w: number; l: number; otl?: number }): Tone => {
  const lost = r.l + (r.otl ?? 0);
  return r.w > lost ? "win" : lost > r.w ? "loss" : "even";
};

/** Mid-sentence form: plain color words and home/road go lowercase ("Blue Home" -> "blue home"); names keep capitals. */
const sentenceCase = (name: string) => {
  const m = /^(.*?)\s+(Home|Road|Remix|Third|Alternate|Throwback|Heritage|Centennial)$/.exec(name);
  if (!m) return colorWord(name);
  return `${colorWord(m[1])} ${/^(Home|Road)$/.test(m[2]) ? m[2].toLowerCase() : m[2]}`;
};

const NOUN: Record<RecordLeague, string> = { nfl: "jersey", nba: "jersey", nhl: "sweater" };

/* ------------------------------------------------- 1. record by uniform -- */

export function uniformRecordCard(league: RecordLeague, teamName: string): UniformRecordCard | null {
  const team = recordTeam(league, teamName);
  if (!team) return null;

  let rows: UniformRecordRow[];
  if (league === "nfl") {
    rows = jerseySplits(team).map((s) => {
      const c = team.combos.find((x) => x.jerseyName === s.label)!;
      return { name: nflJerseyLabel(c, team.name), hex: s.hex, record: fmtRecord(s), games: s.games, tone: toneOfRecord(s) };
    });
  } else {
    rows = [...team.combos]
      .sort((a, b) => gamesOf(b) - gamesOf(a))
      .map((c) => {
        // NHL "Black Home / Home Sweater" says the same thing twice; only a
        // named special keeps its official name underneath.
        const sub =
          league === "nba"
            ? c.edition
            : c.edition && !/^(Home|Road) Sweater$/.test(c.edition)
              ? c.edition
              : undefined;
        return {
          name: c.jerseyName,
          sub: sub && sub !== c.jerseyName ? sub : undefined,
          hex: c.hexes[1],
          record: fmtRecord(c),
          games: gamesOf(c),
          tone: toneOfRecord(c),
        };
      });
  }
  if (rows.length === 0) return null;

  return {
    team: team.name,
    nickname: team.nickname,
    through:
      league === "nfl"
        ? `Through Week ${RECORDS_THROUGH_WEEK}`
        : `Through ${shortIso(league === "nba" ? NBA_RECORDS_THROUGH : NHL_RECORDS_THROUGH)}`,
    overall: fmtRecord(team),
    rows,
    href: `/uniform-records/${team.slug}`,
    noun: NOUN[league],
  };
}

/* ----------------------------------------------- next game's jersey: NFL -- */

const WINDOW_TAG = /^(TNF|SNF|MNF|Wed(nesday)?|Thu(rsday)?|Sat(urday)?|Christmas|Thanksgiving|Black Friday|Netflix|London|Dublin|Paris|Madrid|Munich|Berlin|Melbourne|Rio|São Paulo|Sao Paulo|Mexico City|Toronto)$/i;

/** "★ 1933 Throwback · SNF" -> "1933 Throwback"; "Purple / White" -> "Purple"; "White (Expected)" -> "White". */
export function nflJerseyOnly(label: string): string {
  const first =
    label
      .replace(/★/g, "")
      .split(/\s*·\s*/)
      .map((p) => p.trim())
      .filter((p) => p && !WINDOW_TAG.test(p))[0] ?? "";
  return first.split(/\s*\/\s*/)[0].replace(/\s*\((Expected|Announced|Confirmed)\)/gi, "").trim();
}

const words = (s: string): string[] => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
// Words that say "this is a one-off jersey": a year, or throwback.
const DISTINCT = /^(\d{4}s?|throwback)$/;

/** The record-file jersey the grid label names, or null. Alias first, then exact
 * name, then a one-way word match that must be unique ("Throwback" -> "Royal Blue
 * Throwback"). A label with a year or "throwback" never falls back to a record
 * name without that word ("White 1994 Throwback" is not the everyday "White"). */
function matchNflJersey(team: RecordTeam, label: string): string | null {
  const names = [...new Set(team.combos.map((c) => c.jerseyName))];
  const want = label.toLowerCase();
  const alias = NFL_ALIASES[team.name]?.find((a) => a.schedule.some((s) => s.toLowerCase() === want));
  if (alias && names.includes(alias.record)) return alias.record;
  const exact = names.find((n) => n.toLowerCase() === want);
  if (exact) return exact;
  const lw = words(label);
  if (lw.length === 0) return null;
  const distinct = lw.filter((w) => DISTINCT.test(w));
  const hits = names.filter((n) => {
    const nw = words(n);
    if (!distinct.every((w) => nw.includes(w))) return false;
    return lw.every((w) => nw.includes(w)) || (nw.length > 0 && nw.every((w) => lw.includes(w)));
  });
  return hits.length === 1 ? hits[0] : null;
}

/** "the black jersey", "the Royal Blue Throwback" */
function nflPhrase(name: string): string {
  const pretty = colorWord(name);
  return /throwback|jersey|rush|alternate/i.test(name) ? `the ${pretty}` : `the ${pretty} jersey`;
}

/** The grid label as fans should read it: an aliased jersey carries both names ("Classic Sol" -> "Gold Classic Sol"). */
export function nflUniformName(teamName: string, label: string): string {
  const team = recordTeam("nfl", teamName);
  const match = team && label ? matchNflJersey(team, label) : null;
  return (match && aliasFor(teamName, match)?.display) || label;
}

/** A grid label as a full jersey name from the records data, color first:
 *  "Throwback" -> "Aqua Throwback". Falls back to the label itself. */
export function nflJerseyDisplay(teamName: string, gridLabel: string): string {
  const label = nflJerseyOnly(gridLabel);
  const rec = recordTeam("nfl", teamName);
  const matched = rec && label ? matchNflJersey(rec, label) : null;
  const combo = matched && rec ? rec.combos.find((c) => c.jerseyName === matched) : undefined;
  return combo && rec ? nflJerseyLabel(combo, rec.name) : label;
}

export function nflNextRecord(teamName: string, nickname: string, gridLabel: string, week: number): NextRecord | null {
  const team = recordTeam("nfl", teamName);
  if (!team) return null;
  const label = nflJerseyOnly(gridLabel);
  if (!label || /^(TBA|TBD|Off)$/i.test(label)) return null;
  const href = `/uniform-records/${team.slug}`;
  const match = matchNflJersey(team, label);
  if (match) {
    const split = jerseySplits(team).find((s) => s.label === match)!;
    const c = team.combos.find((x) => x.jerseyName === match)!;
    return {
      text: `${fmtRecord(split)} in ${nflPhrase(nflJerseyLabel(c, team.name))} this season`,
      href,
    };
  }
  // No game in it yet. Only said for a clearly one-off jersey (a year or
  // "Throwback" in its name) that no logged jersey shares a word with, and only
  // when the records run right up to this game, so "first" is a fact.
  const distinct = words(label).filter((w) => DISTINCT.test(w));
  const allWords = new Set(team.combos.flatMap((c) => words(c.jerseyName)));
  if (distinct.length && distinct.every((w) => !allWords.has(w)) && RECORDS_THROUGH_WEEK >= week - 1) {
    return { text: `First game in the ${label} this season`, href };
  }
  return null;
}

/* ----------------------------------------------- next game's jersey: NBA -- */

/** nbaNext.jersey is the short edition ("Icon", "City Edition", "TBA"). */
export function nbaNextRecord(
  teamName: string,
  nickname: string,
  edition: string,
  gameDate: string,
  winter?: WinterTeamEntry,
): NextRecord | null {
  const team = recordTeam("nba", teamName);
  if (!team || !edition || edition === "TBA") return null;
  const ed = edition.replace(/ Edition$/, "");
  const href = `/uniform-records/${team.slug}`;
  const c = team.combos.find((x) => (x.edition ?? "").replace(/ Edition$/, "") === ed);
  if (c) {
    const name = /edition/i.test(c.jerseyName) ? c.jerseyName : `${sentenceCase(c.jerseyName)} ${ed}`;
    return { text: `${fmtRecord(c)} in the ${name} jersey this season`, href };
  }
  if (recordsCoverUpTo(winter, NBA_RECORDS_THROUGH, gameDate)) {
    return { text: `First game in the ${ed} Edition this season`, href };
  }
  return null;
}

/** True when the club has no game between the records' last date and this one. */
function recordsCoverUpTo(winter: WinterTeamEntry | undefined, through: string, gameDate: string): boolean {
  if (!winter) return false;
  return !winter.games.some((g) => g.date > through && g.date < gameDate);
}

/* ----------------------------------------------- next game's jersey: NHL -- */

function nhlCombo(team: RecordTeam, winter: WinterTeamEntry, label: string, home: boolean): RecordCombo | undefined {
  const t = Object.values(nhlTeams()).find((x) => x.name === winter.name);
  const key = t?.key ?? winter.key;
  let jerseyKey: string | undefined;
  if (/^Road White\b/.test(label)) jerseyKey = `${key}-road`;
  else if (/^Home Dark\b/.test(label) || (t && label === t.homeLabel)) jerseyKey = `${key}-home`;
  else if (/^Hometown Remix\b/.test(label)) jerseyKey = `${key}-remix`;
  if (jerseyKey) return team.combos.find((c) => c.jerseyKey === jerseyKey);
  // A named special: its official name has to match one logged sweater exactly.
  const want = label.replace(/ Debut$/, "").toLowerCase();
  const hits = team.combos.filter(
    (c) => (c.edition ?? "").toLowerCase() === want || c.jerseyName.toLowerCase() === want,
  );
  void home;
  return hits.length === 1 ? hits[0] : undefined;
}

/** Color-first name for an NHL call ("Home Black" -> "Black Home"). */
export function nhlSweaterName(winter: WinterTeamEntry, label: string, home: boolean): string {
  const team = recordTeam("nhl", winter.name);
  const c = team ? nhlCombo(team, winter, label, home) : undefined;
  if (c) return c.jerseyName;
  if (/^Road White\b/.test(label)) return "White Road";
  const m = /^Home (.+)$/.exec(label);
  return m ? `${m[1]} Home` : label;
}

export function nhlNextRecord(winter: WinterTeamEntry, label: string, home: boolean, gameDate: string): NextRecord | null {
  const team = recordTeam("nhl", winter.name);
  if (!team || !label) return null;
  const href = `/uniform-records/${team.slug}`;
  const c = nhlCombo(team, winter, label, home);
  if (c) {
    return { text: `${fmtRecord(c)} in the ${sentenceCase(c.jerseyName)} sweater this season`, href };
  }
  if (/Remix|Debut/.test(label) && recordsCoverUpTo(winter, NHL_RECORDS_THROUGH, gameDate)) {
    return { text: `First game in the ${label.replace(/ Debut$/, "")} this season`, href };
  }
  return null;
}

/* ---------------------------------------------------- 2. This Week, NFL -- */

export interface ThisWeekItem {
  /** "Seahawks" */
  team: string;
  logo: string;
  /** "Royal Blue Throwback" */
  uniform: string;
  /** "vs Cowboys · Monday, December 7" */
  detail: string;
  confirmed: boolean;
  href: string;
}

export interface NflThisWeek {
  week: number;
  /** The club's own line: "vs Texans · Sunday, December 6 · 1933 Throwback", or "Bye week". */
  mine: { detail: string; uniform?: string; confirmed?: boolean } | null;
  guide: { href: string; label: string } | null;
  others: ThisWeekItem[];
}

const DAY = 86400000;

function sideIsSpecial(side: SlateSide): boolean {
  const label = nflJerseyOnly(side.uniform);
  if (!label || isWhiteJersey(label) || !isAlternate(label)) return false;
  // A club's everyday jersey shows up all season; a special shows up a few times at most.
  const uses = side.team.games.filter((g) => !g.bye && nflJerseyOnly(g.uniform) === label).length;
  return uses <= 3;
}

/** The newest story (last 21 days) tagged with the club that names this jersey or this week. */
function storyFor(teamSlug: string, label: string, week: number, now: Date): string | null {
  const keys = words(label).filter((w) => !COLOR_RE.test(w) && w.length >= 4);
  const cutoff = now.getTime() - 21 * DAY;
  const hit = getAllPosts()
    .filter((p) => {
      if (!p.teams?.includes(teamSlug) || /-uniform-schedule-/.test(p.slug)) return false;
      const t = Date.parse(`${p.date}T12:00:00Z`);
      if (Number.isNaN(t) || t < cutoff || t > now.getTime() + DAY) return false;
      const hay = `${p.slug} ${p.title}`.toLowerCase();
      return p.slug.includes(`week-${week}-`) || keys.some((k) => hay.includes(k));
    })
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return hit ? `/stories/${hit.slug}` : null;
}

export function nflThisWeek(entry: NflTeamEntry, now: Date): NflThisWeek | null {
  const slate = buildNflWeekSlate(now);
  if (!slate) return null;
  const week = slate.week;

  const g = entry.games.find((x) => x.week === week);
  let mine: NflThisWeek["mine"] = null;
  if (g?.bye) mine = { detail: "Bye week" };
  else if (g) {
    const slateGame = slate.games.find((s) => s.home.team.name === entry.name || s.away?.team.name === entry.name);
    const when = slateGame?.when ?? g.date ?? g.window;
    mine = {
      detail: `${g.home ? "vs" : "at"} ${g.opponent} · ${when}`,
      uniform: nflUniformName(entry.name, nflJerseyOnly(g.uniform)) || undefined,
      confirmed: g.confirmed,
    };
  }

  const guideSlug = `nfl-week-${week}-uniforms-2026`;
  const guide = getAllPosts().some((p) => p.slug === guideSlug)
    ? { href: `/stories/${guideSlug}`, label: `Week ${week} Uniform Guide` }
    : null;

  const sides: { side: SlateSide; opp: string; when: string; order: number }[] = [];
  slate.games.forEach((sg, i) => {
    sides.push({ side: sg.home, opp: `vs ${sg.awayName}`, when: sg.when, order: i });
    if (sg.away) sides.push({ side: sg.away, opp: `at ${sg.home.team.nickname}`, when: sg.when, order: i });
  });

  const others = sides
    .filter(({ side }) => side.team.name !== entry.name && sideIsSpecial(side))
    .sort((a, b) => Number(b.side.game.confirmed) - Number(a.side.game.confirmed) || a.order - b.order)
    .slice(0, 3)
    .map(({ side, opp, when }) => {
      const label = nflJerseyOnly(side.uniform);
      const rec = recordTeam("nfl", side.team.name);
      const matched = rec ? matchNflJersey(rec, label) : null;
      const combo = matched && rec ? rec.combos.find((c) => c.jerseyName === matched) : undefined;
      return {
        team: side.team.nickname,
        logo: side.team.logo,
        uniform: combo && rec ? nflJerseyLabel(combo, rec.name) : label,
        detail: `${opp} · ${when.replace(/, (January|February|March|April|May|June|July|August|September|October|November|December) /, (_m, mo: string) => `, ${mo.slice(0, 3)} `)}`,
        confirmed: side.game.confirmed,
        href: storyFor(side.team.slug, label, week, now) ?? `/stories/${side.team.scheduleSlug}`,
      };
    });

  if (!mine && !guide && others.length === 0) return null;
  return { week, mine, guide, others };
}

/* ----------------------------------------------- 2. This Week, NBA / NHL -- */

export interface WinterWeekGame {
  /** "Tonight" / "Thu, Dec 3" */
  day: string;
  matchup: string;
  /** Color first where we know it. */
  uniform?: string;
  isToday: boolean;
}

export interface WinterThisWeek {
  games: WinterWeekGame[];
  links: { href: string; label: string }[];
  nextRecord: NextRecord | null;
}

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const TRACKER: Record<"nba" | "nhl", { slug: string; label: string }> = {
  nba: { slug: "nba-uniform-tracker-2026-27", label: "NBA Uniform Tracker" },
  nhl: { slug: "nhl-uniform-tracker-2026-27", label: "NHL Uniform Tracker" },
};

/** A game's jersey in words, color first where we know it: NHL "Navy Remix",
 *  NBA "Gold (Icon)". Undefined when nothing is logged or expected. */
export function winterUniformLabel(entry: WinterTeamEntry, g: WinterTeamEntry["games"][number]): string | undefined {
  if (entry.league === "nhl") {
    const call = g.uniform ?? g.expected;
    return call ? nhlSweaterName(entry, call, g.home) : undefined;
  }
  const ed = g.uniform ?? g.expected;
  if (!ed) return undefined;
  const short = ed.replace(/ Edition$/, "").replace(/ White$/, "");
  const color = NBA_TILE_COLORS[`${entry.key}-${short.toLowerCase().replace(/ /g, "-")}.jpg`];
  return color ? `${color} (${short})` : ed;
}

/** Up to four games in the next seven days (at least the next game). */
export function winterThisWeek(entry: WinterTeamEntry, now: Date): WinterThisWeek | null {
  const today = mlbEtToday(now);
  const [y, m, d] = today.split("-").map(Number);
  const horizon = new Date(Date.UTC(y, m - 1, d) + 6 * DAY).toISOString().slice(0, 10);
  const upcoming = entry.games.filter((g) => g.date >= today && !(g.date === today && g.result));
  if (upcoming.length === 0) return null;
  const week = upcoming.filter((g) => g.date <= horizon).slice(0, 4);
  const list = week.length > 0 ? week : upcoming.slice(0, 1);

  const label = (g: (typeof list)[number]) => winterUniformLabel(entry, g);

  const games = list.map((g) => {
    const [gy, gm, gd] = g.date.split("-").map(Number);
    const dow = DOW[new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay()];
    const isToday = g.date === today;
    const opp = g.opp?.nickname ?? g.opponent;
    return {
      day: isToday ? "Tonight" : `${dow}, ${MON[gm - 1]} ${gd}`,
      matchup: `${g.home ? "vs" : "at"} ${opp}`,
      uniform: label(g),
      isToday,
    };
  });

  const slugs = new Set(getAllPosts().map((p) => p.slug));
  const links: WinterThisWeek["links"] = [];
  const tracker = TRACKER[entry.league];
  if (slugs.has(tracker.slug)) links.push({ href: `/stories/${tracker.slug}`, label: tracker.label });
  const stem = entry.scheduleSlug.replace(/-uniform-schedule-2026-27$/, "");
  const story = [`${stem}-record-in-every-jersey-2026-27`, `${stem}-record-in-every-sweater-2026-27`].find((s) => slugs.has(s));
  if (story) links.push({ href: `/stories/${story}`, label: `The ${possessive(entry.nickname)} Record In Every ${entry.league === "nba" ? "Jersey" : "Sweater"}` });

  let nextRecord: NextRecord | null = null;
  if (entry.league === "nhl") {
    const next = upcoming[0];
    const call = next.uniform ?? next.expected;
    if (call) nextRecord = nhlNextRecord(entry, call, next.home, next.date);
  }

  return { games, links, nextRecord };
}
