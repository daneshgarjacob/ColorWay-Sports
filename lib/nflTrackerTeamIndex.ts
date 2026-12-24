import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { TEAM_LOGOS, teamSlug } from "@/lib/teamLogos";
import { nflTrackerCards } from "@/lib/nflTrackerCards";
import jerseyManifest from "@/content/data/nfl-tracker-jersey-files.json";

// Per-team NFL uniform calendars, built from the week-by-week grid that already
// lives inside each "<team>-uniform-schedule-2026" post.
//
// The schedule posts are the highest-earning format on the site and they already
// carry the data — week, opponent, home or away, which jersey, and whether the
// team has confirmed it. This turns that grid into a real page you can look at,
// the way /mlb-tracker/<team> does for baseball, instead of leaving it buried
// two-thirds of the way down an article.
//
// Nothing is duplicated: edit the grid in the post and the calendar follows.

const postsDirectory = path.join(process.cwd(), "content/posts");

// 2026 Week 1 opens Thursday, September 10. Cross-checked against six confirmed
// dates in the Bills post (Wk2 Thu Sep 17, Wk3 Sun Sep 27, Wk4 Sun Oct 4,
// Wk8 Sun Nov 1, Wk12 Thanksgiving Thu Nov 26, Wk15 Sat Dec 19) — all consistent.
const WEEK_ONE_THURSDAY = Date.UTC(2026, 8, 10);

export interface NflGame {
  week: number;
  /** "vs Lions" / "at Texans" / "Bye". */
  matchup: string;
  opponent: string;
  home: boolean;
  bye: boolean;
  /** Jersey label with the confirmation star stripped, e.g. "Blue Primary". */
  uniform: string;
  /** True when the club has officially announced this game's uniform. */
  confirmed: boolean;
  background: string;
  textColor: string;
  /** "Thu, Sep 10 – Mon, Sep 14" — the week's window, not a specific kickoff. */
  window: string;
  /** Exact date when the post states one for this week, else undefined. */
  date?: string;
  /** Jersey photo for the cell: the tracker card's own photo once the game is
   *  logged, otherwise the club's photo whose name matches the jersey label. */
  img?: string;
}

export interface NflTeamEntry {
  key: string;
  name: string;
  slug: string;
  nickname: string;
  color: string;
  logo: string;
  scheduleSlug: string;
  games: NflGame[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function fmt(ms: number): string {
  const d = new Date(ms);
  return `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function weekWindow(week: number): string {
  const thu = WEEK_ONE_THURSDAY + (week - 1) * 7 * 86400000;
  return `${fmt(thu)} – ${fmt(thu + 4 * 86400000)}`;
}

const stripTags = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&middot;/g, "·")
    // The confirmation star is written as a numeric entity in some posts and as a
    // literal ★ in others; both have to survive to here or the game reads as
    // unconfirmed on the calendar.
    .replace(/&#9733;|&starf;|&#x2605;/gi, "★")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .trim();

// One cell of the week grid: an outer styled div wrapping WEEK n / matchup / jersey.
const CELL = new RegExp(
  '<div style="([^"]*)">\\s*<div style="[^"]*">WEEK\\s*(\\d+)</div>' +
    '\\s*<div style="[^"]*">(.*?)</div>' +
    '\\s*<div style="[^"]*">(.*?)</div>',
  "gs"
);

// "Week 11 vs. Dolphins &middot; Sunday, November 22" in the confirmed-dates block.
const CONFIRMED_DATE = /Week\s+(\d+)[^·<]*·\s*([A-Z][a-z]+day,\s+[A-Z][a-z]+\s+\d{1,2})/g;

function parseGames(markdown: string): NflGame[] {
  const dates = new Map<number, string>();
  for (const m of stripTags(markdown).matchAll(CONFIRMED_DATE)) {
    dates.set(Number(m[1]), m[2]);
  }

  const games: NflGame[] = [];
  for (const m of markdown.matchAll(CELL)) {
    const [, style, weekStr, matchupRaw, uniformRaw] = m;
    const week = Number(weekStr);
    const matchup = stripTags(matchupRaw);
    const uniformText = stripTags(uniformRaw);
    const confirmed = uniformText.startsWith("★");
    const bye = /^bye$/i.test(matchup);

    const bg = /background:\s*([^;"]+)/.exec(style);
    const fg = /(?:^|[;\s])color:\s*([^;"]+)/.exec(style);

    games.push({
      week,
      matchup,
      opponent: matchup.replace(/^(vs\.?|at)\s+/i, "").trim(),
      home: /^vs/i.test(matchup),
      bye,
      uniform: uniformText.replace(/^★\s*/, "").trim(),
      confirmed,
      background: bg ? bg[1].trim() : "#f1f3f8",
      textColor: fg ? fg[1].trim() : "#333",
      window: weekWindow(week),
      date: dates.get(week),
    });
  }

  games.sort((a, b) => a.week - b.week);
  return games;
}

// Color words in jersey labels and photo names, folded to one family each so
// "Scarlet" matches a "red" photo and never a "white" one.
const COLOR_WORDS: Record<string, string> = {
  white: "white", black: "black", red: "red", scarlet: "red", cardinal: "red", crimson: "red",
  blue: "blue", royal: "blue", navy: "navy", powder: "powder", purple: "purple", gold: "gold",
  green: "green", kelly: "green", orange: "orange", silver: "silver", gray: "silver", grey: "silver",
  teal: "teal", aqua: "teal", brown: "brown", yellow: "gold", maroon: "red", burgundy: "red", color: "",
};

// [nickname, label pattern, photo file] for specials the color matcher can't name.
export const NAMED_SPECIAL_PHOTOS: [string, RegExp, string][] = [
  ["ravens", /darkness/, "ravens-black-alternate.jpg"],
  ["eagles", /kelly green/, "eagles-kelly-green-alternate.jpg"], // Wk 9 and Wk 16
  ["jets", /black on black/, "jets-black-alternate.jpg"],
  ["panthers", /panther blue/, "panthers-blue-alternate.jpg"],
  ["broncos", /midnight navy/, "broncos-navy-alternate.jpg"],
  ["vikings", /winter warrior/, "vikings-white-alternate.jpg"],
  ["patriots", /pat patriot/, "patriots-red-throwback.jpg"],
  ["saints", /white alt/, "saints-white-alternate.jpg"],
  ["buccaneers", /white 19?76/, "buccaneers-white-76.jpg"],
  // 12/3 sweep (scripts/check-jersey-images.mjs). Each pair matches the photo
  // the club's own logged tracker cards use for that label, or the post's text.
  ["titans", /titans blue/, "titans-light-blue-home.jpg"], // Wk 2/5/7 cards
  ["commanders", /hail raiser/, "commanders-black-alternate.jpg"], // Wk 11 card
  ["texans", /deep steel blue/, "texans-navy-htown.jpg"], // Wk 2/12 cards (TEXANS wordmark navy)
  ["texans", /^all white/, "texans-white-liberty.jpg"], // Wk 5 card
  ["texans", /^blue alternate/, "texans-navy-2nd-alternate.jpg"], // the H-Town Blue alternate
  ["dolphins", /dark water/, "dolphins-navy-rivalries.jpg"], // Dark Water Rivalries
  ["broncos", /^(orange )?throwback/, "broncos-mile-high-orange.jpg"], // Orange Crush, Wk 6 card
  ["bills", /^red helmet · blue/, "bills-royal-home.jpg"], // Wk 15 vs Bears: red helmet with the blue jersey, white pants (Bills post 12/15)
  ["bills", /^red helmet/, "bills-white-road.jpg"], // Christmas: red helmet with the white set
  // 12/3 store photos (Fanatics/NFL Shop front laydowns) for the last four gaps.
  ["bears", /1936/, "bears-white-1936-classic.jpg"], // white 1936 Classic alternate
  ["patriots", /nor.?easter/, "patriots-blue-rivalries.jpg"], // Storm Blue Rivalries = Nor'easter
  ["49ers", /red 1994/, "49ers-red-1994-throwback.jpg"], // scarlet 1994 throwback alternate
  ["titans", /music city/, "titans-navy-music-city.jpg"], // 2026 Rivalries, Music City script
];

const JERSEY_DIR = path.join(process.cwd(), "public/images/posts/nfl-tracker-jerseys");
let jerseyFiles: string[] | null = null;

// Picks a jersey photo for one week. A logged game uses the photo on its tracker
// card, which is what the club actually wore. Otherwise match the jersey half of
// the label ("Powder Blue · Gold Pants" -> "powder blue") against the club's photo
// names, falling back to its home or road photo for a plain "White" or color.
function jerseyImage(teamName: string, nickname: string, g: NflGame): string | undefined {
  if (g.bye) return undefined;
  const card = nflTrackerCards().find(
    (c) => c.week === g.week && (c.away === teamName || c.home === teamName)
  );
  const side = card ? card.sides[card.away === teamName ? 0 : 1] : undefined;
  if (side?.img) return side.img;

  // The folder also holds the D5 card's "-cut.webp" cutouts; only originals are candidates
  // (a cutout sorts ahead of its .jpg and would otherwise win every tie).
  // ISR re-renders run without public/, so fall back to the list written at
  // build time (scripts/gen-nfl-jersey-manifest.mjs) instead of finding nothing.
  if (!jerseyFiles)
    jerseyFiles = fs.existsSync(JERSEY_DIR)
      ? fs.readdirSync(JERSEY_DIR).filter((f) => !/-cut\.webp$/i.test(f))
      : (jerseyManifest as string[]);
  const prefix = `${nickname.toLowerCase()}-`;
  const mine = jerseyFiles.filter((f) => f.startsWith(prefix));
  if (!mine.length) return undefined;

  // Named specials whose label carries no color word ("Darkness Falls") or a
  // filler word ("Black on Black") never matched a photo, so the club's
  // "This Week" box showed no jersey (Jake 11/13, Ravens Darkness Falls MNF).
  // Only verified pairs: a wrong jersey is worse than none.
  const label = g.uniform.toLowerCase();
  const alias = NAMED_SPECIAL_PHOTOS.find(([nick, re]) => nick === nickname.toLowerCase() && re.test(label));
  if (alias && mine.includes(alias[2])) return `/images/posts/nfl-tracker-jerseys/${alias[2]}`;

  const jersey = g.uniform.split("·")[0].toLowerCase();
  const words = jersey.match(/[a-z0-9]+/g)?.filter((w) => w !== "jersey" && w !== "set") ?? [];
  const colorOf = (w: string) => COLOR_WORDS[w];
  const labelColors = new Set(words.map(colorOf).filter(Boolean));
  const venue = g.home ? "home" : "road";

  let best: string | undefined;
  let bestScore = 0;
  for (const f of mine) {
    const name = f.slice(prefix.length).replace(/\.\w+$/, "").split("-");
    // Never show a jersey in a different color than the label names.
    const fileColors = new Set(name.map(colorOf).filter(Boolean));
    if (labelColors.size && [...fileColors].some((c) => !labelColors.has(c))) continue;
    let score = words.filter((w) => name.includes(w) || (colorOf(w) && fileColors.has(colorOf(w)))).length;
    if (!score) continue;
    if (name.includes(venue)) score += 0.5; // tie-break: the venue's own photo
    // Next tie-break: the club's everyday photo over a special in the same
    // color. A plain "White" or "Purple" on the road tied between the regular
    // jersey and an alternate and took whichever sorted first (12/3: Cowboys
    // Arctic White, Rams Fearsome White, Ravens purple alternate).
    else if (name.every((w) => colorOf(w) !== undefined || w === "home" || w === "road" || w === "primary")) score += 0.25;
    if (score > bestScore) {
      best = f;
      bestScore = score;
    }
  }
  // A named special ("Darkness Falls", "1994 Throwback") with no matching photo
  // gets no picture rather than the wrong one. Only a plain color label falls
  // back to the club's home or road photo.
  const special = words.some((w) => !colorOf(w));
  if (best && special && words.filter((w) => !colorOf(w)).every((w) => !best!.includes(w)) && labelColors.size === 0) best = undefined;
  // A one-off jersey ("Purple Rising", "1994 Throwback") must match its own
  // photo by name; a plain color photo is a different jersey (Jake 11/5: the
  // Ravens tile showed the old purple home for Purple Rising).
  const DISTINCT = /^(throwback|rising|noise|heritage|legacy|\d{4})$/;
  const distinct = words.filter((w) => DISTINCT.test(w));
  if (best && distinct.length && !words.some((w) => !colorOf(w) && best!.includes(w))) best = undefined;
  if (best && special) {
    const name = best.slice(prefix.length).replace(/\.\w+$/, "").split("-");
    const specialHit = words.some((w) => !colorOf(w) && name.includes(w));
    const fileSpecial = name.some((w) => !colorOf(w) && w !== "home" && w !== "road" && w !== "primary");
    if (!specialHit && fileSpecial) best = undefined;
  }
  return best ? `/images/posts/nfl-tracker-jerseys/${best}` : undefined;
}

let cache: NflTeamEntry[] | null = null;

/** Every NFL club whose schedule post carries a parseable week-by-week grid. */
export function buildNflTeamIndex(): NflTeamEntry[] {
  if (cache) return cache;
  if (!fs.existsSync(postsDirectory)) return (cache = []);

  // NFL clubs, straight off the shared logo map so this can never drift.
  const nflTeams = Object.entries(TEAM_LOGOS)
    .filter(([, logo]) => logo.includes("/nfl-"))
    .map(([name, logo]) => ({ name, logo, slug: teamSlug(name) }));

  const files = fs.readdirSync(postsDirectory).filter((f) => f.endsWith("-uniform-schedule-2026.md"));

  const out: NflTeamEntry[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(postsDirectory, file), "utf8");
    const { data, content } = matter(raw);
    if (String(data.league) !== "nfl") continue;

    const tagged: string[] = data.teams || [];
    const team = nflTeams.find((t) => tagged.includes(t.slug));
    if (!team) continue; // league-wide hub post, or an untagged one

    const games = parseGames(content);
    if (games.length < 17) continue; // no grid yet — see the gap list in the README of this build

    const nickname = team.name.split(" ").slice(-1)[0];
    for (const g of games) g.img = jerseyImage(team.name, nickname, g);
    const firstHex = /#([0-9a-fA-F]{6})/.exec(String(data.gradient ?? ""));

    out.push({
      key: teamSlug(nickname),
      name: team.name,
      slug: team.slug,
      nickname,
      color: firstHex ? `#${firstHex[1]}` : "#0b0b0f",
      logo: team.logo,
      scheduleSlug: file.replace(/\.md$/, ""),
      games,
    });
  }

  out.sort((a, b) => a.name.localeCompare(b.name));
  cache = out;
  return out;
}

export function allNflTeamKeys(): string[] {
  return buildNflTeamIndex().map((t) => t.key);
}

export function nflTeamByKey(key: string): NflTeamEntry | undefined {
  return buildNflTeamIndex().find((t) => t.key === key);
}

/** Games per jersey, most-worn first, byes excluded. */
export function nflUniformUsage(entry: NflTeamEntry) {
  const counts = new Map<string, { uniform: string; total: number; confirmed: number; background: string; textColor: string }>();
  for (const g of entry.games) {
    if (g.bye) continue;
    const hit = counts.get(g.uniform) ?? {
      uniform: g.uniform,
      total: 0,
      confirmed: 0,
      background: g.background,
      textColor: g.textColor,
    };
    hit.total += 1;
    if (g.confirmed) hit.confirmed += 1;
    counts.set(g.uniform, hit);
  }
  return [...counts.values()].sort((a, b) => b.total - a.total);
}

/** Week cells grouped into the calendar months they fall in. */
export function nflGamesByMonth(entry: NflTeamEntry) {
  const buckets = new Map<string, NflGame[]>();
  for (const g of entry.games) {
    const thu = new Date(WEEK_ONE_THURSDAY + (g.week - 1) * 7 * 86400000);
    const label = `${["January","February","March","April","May","June","July","August","September","October","November","December"][thu.getUTCMonth()]} ${thu.getUTCFullYear()}`;
    buckets.set(label, [...(buckets.get(label) ?? []), g]);
  }
  return [...buckets.entries()].map(([month, games]) => ({ month, games }));
}
