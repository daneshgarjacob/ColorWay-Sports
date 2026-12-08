import fs from "fs";
import path from "path";
import { buildNflWeekSlate, type SlateSide } from "./nflWeekSlate";
import { isAlternate } from "./nflWeek";
import { NBA_TILE_COLORS } from "./nbaTileColors";
import { nbaTile } from "./nbaTiles";
import { TEAM_LOGOS, teamSlug } from "./teamLogos";
import { getAllPosts } from "./posts";
import { cfbTeamBySchool, cfbLookTile, monogram } from "./cfbTeams";
import { bowlGamesBetween, kickoffLabel, matchupTitle } from "./bowlGames";
import kickoffData from "@/content/data/nfl-kickoffs-2026.json";

// The Weekend Uniform Hub (/weekend): every NFL, college, NBA and NHL game from
// Friday to Monday with both teams' uniforms, built from data the site already
// keeps. Nothing here is typed in for the page:
//   NFL     the 32 schedule grids + tracker cards (buildNflWeekSlate), kickoff
//           times (content/data/nfl-kickoffs-2026.json), and the week's guide
//           post (nfl-week-<n>-uniforms-2026) for TV, look wording, status
//           labels and our matchup grades.
//   College the "## ... Championship Game: A At B" sections of college guide
//           posts that carry an italic date line in the window, bowl games from
//           content/data/bowl-games-2026-27.json, and the school schedule grids.
//   NBA     scripts/data/nba-schedule-2026-27.txt + the league's announced
//           uniform schedule + our grades + the NBA Cup knockout file.
//   NHL     content/data/winter-schedules.json + the NHL game log (announced
//           specials, confirmed games, grades) + plain sweater words.
// The window is worked out from the date the page is rendered, so it rolls
// over to the next weekend on Tuesday without anyone touching it.

export type HubStatus = "Confirmed" | "Scheduled" | "Reported" | "Expected" | "Worn";
export type HubLeague = "NFL" | "CFB" | "NBA" | "NHL";

export type HubSide = {
  name: string;
  logo?: string;
  mono?: string;
  look?: string;
  status?: HubStatus;
  img?: string;
  /** Hometown Remix studio photos are full-bleed, not product shots. */
  cover?: boolean;
  href?: string;
};

export type HubGame = {
  id: string;
  league: HubLeague;
  /** ISO date (Eastern). */
  date: string;
  time?: string;
  tv?: string;
  place?: string;
  /** Conference, "NBA Cup Quarterfinal", "Hometown Remix". */
  label?: string;
  labelLogo?: string;
  special: boolean;
  tag?: string;
  grade?: string;
  away: HubSide;
  home: HubSide;
  /** "at" for a home game, "vs." at a neutral site. */
  joiner: "at" | "vs.";
  link?: { href: string; label: string };
  /** Featured card copy, from our own guide when it has it. */
  title?: string;
  why?: string;
  score?: string;
};

export type WeekendHub = {
  fri: string;
  mon: string;
  days: string[];
  rangeLabel: string;
  year: number;
  nfl: {
    week: number;
    games: HubGame[];
    byes: string[];
    guide?: { slug: string; title: string };
    earlier: number;
  };
  cfb: { games: HubGame[]; guides: { slug: string; title: string }[] };
  nba: { special: HubGame[]; rest: HubGame[] };
  nhl: { special: HubGame[]; rest: HubGame[] };
  featured: HubGame[];
};

// ---------------------------------------------------------------- dates ----

const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function etIso(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
}
function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function dow(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Friday..Monday: the current weekend from Friday through Monday, else the next one. */
export function weekendWindow(now = new Date()): { fri: string; mon: string; days: string[] } {
  const today = etIso(now);
  const w = dow(today);
  // Fri 0, Sat 1, Sun 2, Mon 3 days into the weekend; Tue-Thu look ahead.
  const back: Record<number, number> = { 5: 0, 6: 1, 0: 2, 1: 3 };
  const fri = w in back ? addDays(today, -back[w]) : addDays(today, 5 - w);
  const days = [0, 1, 2, 3].map((i) => addDays(fri, i));
  return { fri, mon: days[3], days };
}

/** "Friday, December 4" */
export function dayHeading(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${DOW[dow(iso)]}, ${MONTHS[m - 1]} ${d}`;
}

function rangeLabel(fri: string, mon: string): string {
  const [, m1, d1] = fri.split("-").map(Number);
  const [, m2, d2] = mon.split("-").map(Number);
  return m1 === m2 ? `${MONTHS[m1 - 1]} ${d1} To ${d2}` : `${MONTHS[m1 - 1]} ${d1} To ${MONTHS[m2 - 1]} ${d2}`;
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function readPost(slug: string): string | null {
  try {
    return fs.readFileSync(path.join(process.cwd(), "content", "posts", `${slug}.md`), "utf8");
  } catch {
    return null;
  }
}

function statusWord(s: string | undefined): HubStatus | undefined {
  const w = (s ?? "").toLowerCase();
  if (w === "confirmed") return "Confirmed";
  if (w === "scheduled") return "Scheduled";
  if (w === "reported") return "Reported";
  if (w === "expected") return "Expected";
  if (w === "worn") return "Worn";
  return undefined;
}

const GRADE_ORDER = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"];
const gradeRank = (g?: string) => (g ? GRADE_ORDER.indexOf(g) : 99);

// ------------------------------------------------------------------ NFL ----

type Kickoff = { week: number; away: string; home: string; kickoff: string; venue?: string; neutral?: boolean };
const KICKOFFS = (kickoffData as { games: Kickoff[] }).games;

type GuideGame = {
  time?: string;
  tv?: string;
  away?: { look: string; status?: HubStatus };
  home?: { look: string; status?: HubStatus };
  grade?: string;
  score?: string;
  title?: string;
  why?: string;
  story?: string;
};

/** Every "- **Away at Home**, time, TV. Away: look (status). ..." line of a week guide. */
function parseNflGuide(md: string, names: { away: string; home: string; awayNick: string; homeNick: string }[]): Map<string, GuideGame> {
  const out = new Map<string, GuideGame>();
  const lines = md.split("\n");
  // H3 sections ("### Kansas City Chiefs At Los Angeles Rams: Classic Sol ...").
  const sections: { head: string; body: string }[] = [];
  let cur: { head: string; body: string } | null = null;
  for (const l of lines) {
    if (l.startsWith("### ")) {
      cur = { head: l.slice(4).trim(), body: "" };
      sections.push(cur);
    } else if (l.startsWith("## ")) {
      cur = null;
    } else if (cur) cur.body += `${l}\n`;
  }
  for (const n of names) {
    const key = `${n.away}|${n.home}`;
    const g: GuideGame = {};
    const bullet = lines.find((l) => l.startsWith(`- **${n.away} at ${n.home}**`));
    if (bullet) {
      const rest = bullet.slice(`- **${n.away} at ${n.home}**`.length).replace(/^,\s*/, "");
      const tm = rest.match(/^(\d{1,2}:\d{2}) ([ap])\.m\. ET, ([^.]+)\./);
      if (tm) {
        g.time = `${tm[1]} ${tm[2].toUpperCase()}M ET`;
        g.tv = tm[3].replace(/ and /g, ", ");
      }
      const sideRe = (nick: string) => new RegExp(`${nick.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: ([^()]+?) \\((confirmed|scheduled|expected|reported|worn)\\)`, "i");
      const a = rest.match(sideRe(n.awayNick));
      const h = rest.match(sideRe(n.homeNick));
      if (a) g.away = { look: cap(a[1].trim()), status: statusWord(a[2]) };
      if (h) g.home = { look: cap(h[1].trim()), status: statusWord(h[2]) };
      g.grade = rest.match(/Matchup grade: ([A-F][+-]?)/)?.[1];
      g.score = rest.match(/Final: ([^.]+?\d+, [^.]+?\d+)/)?.[1];
    }
    const sec = sections.find((s) => s.head.toLowerCase().startsWith(`${n.away} at ${n.home}`.toLowerCase()));
    if (sec) {
      g.title = sec.head;
      const para = sec.body.split("\n").find((p) => /Our matchup grade/.test(p));
      // First sentence of the paragraph that carries the grade, minus a
      // leading "**Sunday, 1:00 p.m. ET, FOX.**" label. "p.m." never ends one.
      const clean = para
        ?.replace(/^\*\*(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)[^*]*\*\*\s*/, "")
        .replace(/\*\*/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
      const first = clean?.match(/^(.+?(?<!\b[ap]\.m)[.!?]["\u201d]?)(\s|$)/)?.[1];
      // A card line, not a paragraph: skip anything long or about the grade.
      if (first && first.length > 30 && first.length <= 180 && !/Our matchup grade/.test(first)) g.why = first;
      g.story = [...sec.body.matchAll(/\]\(\/stories\/([a-z0-9-]+)\)/g)].map((m) => m[1]).find((s) => !/uniform-schedule-2026$/.test(s));
    }
    out.set(key, g);
  }
  return out;
}

function nflSide(s: SlateSide | null, name: string, guide?: { look: string; status?: HubStatus }): HubSide {
  if (!s) return { name, look: guide?.look, status: guide?.status, mono: monogram(name) };
  const fallbackStatus: HubStatus =
    s.look.state === "worn" ? "Worn" : s.look.state === "confirmed" || s.look.state === "jersey" || s.game.confirmed ? "Confirmed" : "Expected";
  return {
    name: s.team.nickname,
    logo: s.team.logo,
    look: guide?.look ?? `${s.uniform} jersey`,
    status: guide?.status ?? fallbackStatus,
    img: s.game.img,
    href: `/stories/${s.team.scheduleSlug}`,
  };
}

function buildNfl(fri: string, mon: string) {
  // The slate is the NFL week that contains this Friday (weeks roll on Tuesday).
  const friNoon = new Date(`${fri}T17:00:00Z`);
  const slate = buildNflWeekSlate(friNoon);
  if (!slate) return { week: 0, games: [] as HubGame[], byes: [] as string[], earlier: 0 };
  const guideSlug = `nfl-week-${slate.week}-uniforms-2026`;
  const guidePost = getAllPosts().find((p) => p.slug === guideSlug);
  const md = guidePost ? readPost(guideSlug) ?? "" : "";
  const names = slate.games.map((g) => ({
    away: g.away?.team.name ?? g.awayName,
    home: g.home.team.name,
    awayNick: g.away?.team.nickname ?? g.awayName,
    homeNick: g.home.team.nickname,
  }));
  const guide = md ? parseNflGuide(md, names) : new Map<string, GuideGame>();

  const games: HubGame[] = [];
  let earlier = 0;
  for (const g of slate.games) {
    const k = KICKOFFS.find((x) => x.week === slate.week && x.home === g.home.team.nickname);
    let date: string | undefined;
    let time: string | undefined;
    if (k) {
      const at = new Date(k.kickoff);
      date = etIso(at);
      time = at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }) + " ET";
    } else {
      const t = Date.parse(`${g.when} ${fri.slice(0, 4)}`);
      if (!Number.isNaN(t)) date = new Date(t).toISOString().slice(0, 10);
    }
    if (!date) continue;
    if (date < fri) {
      earlier++;
      continue;
    }
    if (date > mon) continue;
    const gg = guide.get(`${g.away?.team.name ?? g.awayName}|${g.home.team.name}`) ?? {};
    const away = nflSide(g.away, g.awayName, gg.away);
    const home = nflSide(g.home, g.home.team.nickname, gg.home);
    const special = isAlternate(g.home.uniform) || (g.away ? isAlternate(g.away.uniform) : false);
    const story = gg.story && getAllPosts().some((p) => p.slug === gg.story) ? gg.story : undefined;
    games.push({
      id: `nfl-${slate.week}-${teamSlug(g.home.team.nickname)}`,
      league: "NFL",
      date,
      time: gg.time ?? time,
      tv: gg.tv,
      place: k?.neutral ? k.venue : undefined,
      special,
      tag: special ? "Special Look" : undefined,
      grade: gg.grade,
      away,
      home,
      joiner: k?.neutral ? "vs." : "at",
      link: story
        ? { href: `/stories/${story}`, label: "The full uniform story" }
        : { href: `/stories/${g.home.team.scheduleSlug}`, label: `${g.home.team.nickname} Uniform Schedule` },
      title: gg.title,
      why: gg.why,
      score: gg.score ?? g.score,
    });
  }
  games.sort((a, b) => a.date.localeCompare(b.date) || timeVal(a.time) - timeVal(b.time) || a.home.name.localeCompare(b.home.name));
  return {
    week: slate.week,
    games,
    byes: slate.byes.map((t) => t.nickname).sort(),
    guide: guidePost ? { slug: guideSlug, title: guidePost.title } : undefined,
    earlier,
  };
}

function timeVal(t?: string): number {
  if (t && /^noon/i.test(t)) return 12 * 60;
  const m = t?.match(/(\d{1,2})(?::(\d{2}))?\s*([AP])M/i);
  if (!m) return 9999;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "P") h += 12;
  return h * 60 + Number(m[2] ?? 0);
}

// -------------------------------------------------------------- College ----

const CONF_LOGO: Record<string, string> = {
  SEC: "ncaa-conf-sec", "Big Ten": "ncaa-conf-big-ten", "Big 12": "ncaa-conf-big-12", ACC: "ncaa-conf-acc",
  American: "ncaa-conf-american-conference", MAC: "ncaa-conf-mac", "Pac-12": "ncaa-conf-pac-12",
  "Mountain West": "ncaa-conf-mountain-west", "Sun Belt": "ncaa-conf-sun-belt", "Conference USA": "ncaa-conf-conference-usa",
};

const DATE_LINE = /^\*(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}), ([^*]+?)\.\*\s*$/;

function cfbSide(school: string, look: string | undefined, status: HubStatus | undefined): HubSide {
  const team = cfbTeamBySchool(school);
  return {
    name: school,
    logo: team?.logo,
    mono: team?.logo ? undefined : monogram(school),
    look: look ? cap(look) : undefined,
    status: look ? status : undefined,
    img: look ? cfbLookTile(team, look) : undefined,
    href: team?.schedule,
  };
}

/** Title-game sections of college guide posts dated inside the window. */
function cfbFromGuides(days: string[], year: number) {
  const games: HubGame[] = [];
  const guides: { slug: string; title: string }[] = [];
  const posts = getAllPosts()
    .filter((p) => p.league === "college")
    .sort((a, b) => (b.updatedDate || b.date).localeCompare(a.updatedDate || a.date))
    .slice(0, 80);
  for (const p of posts) {
    const md = readPost(p.slug);
    if (!md || !/^\*(Friday|Saturday|Sunday|Monday), /m.test(md)) continue;
    const parts = md.split(/^## /m).slice(1);
    let used = false;
    for (const part of parts) {
      const [headLine, ...rest] = part.split("\n");
      const head = headLine.trim();
      const m = head.match(/^(.+?): (.+?) (At|Vs\.) (.+)$/);
      if (!m) continue;
      const dl = rest.map((l) => l.trim()).filter(Boolean)[0]?.match(DATE_LINE);
      if (!dl) continue;
      const mon = MONTHS.indexOf(dl[2]) + 1;
      const yr = mon < 6 ? year + 1 : year;
      const date = `${yr}-${String(mon).padStart(2, "0")}-${dl[3].padStart(2, "0")}`;
      if (!days.includes(date)) continue;
      // "4 p.m. ET on ABC, Mercedes-Benz Stadium, Atlanta"
      const info = dl[4];
      const tm = info.match(/^((?:\d{1,2}(?::\d{2})? [ap]\.m\.)|noon) ET(?: on ([^,]+))?,?\s*(.*)$/i);
      const time = tm ? `${tm[1].replace(/\./g, "").replace(/^noon$/i, "Noon").toUpperCase().replace("NOON", "Noon")} ET` : undefined;
      // Bold team lines: "**Georgia: red helmet, red jersey, silver pants (Expected).**"
      // After the game the label reads "(Confirmed, worn)", which counts as Worn.
      const sideLines = [...part.matchAll(/^\*\*([^*:]+?): ([^*]+?) \((Expected|Confirmed|Scheduled|Reported|Worn)(, worn)?\)\.\*\*/gm)].map(
        (s) => (s[4] ? Object.assign([...s], { 3: "Worn" }) : s) as RegExpMatchArray
      );
      const a = m[2].trim();
      const b = m[4].trim();
      // "A At B": B hosts. "A Vs. B" at a neutral site: the guide lists the
      // designated home team's look first, so that team is home.
      let homeName = b;
      if (m[3] === "Vs." && sideLines[0]) homeName = sideLines[0][1].trim() === a ? a : b;
      const awayName = homeName === a ? b : a;
      const look = (n: string) => sideLines.find((s) => s[1].trim() === n);
      const la = look(awayName);
      const lh = look(homeName);
      const conf = m[1].replace(/ Championship Game$/, "").trim();
      games.push({
        id: `cfb-${teamSlug(conf)}-${date}`,
        league: "CFB",
        date,
        time,
        tv: tm?.[2]?.trim(),
        place: tm?.[3]?.trim() || undefined,
        label: conf,
        labelLogo: CONF_LOGO[conf] ? `/logos/leagues/${CONF_LOGO[conf]}.png` : undefined,
        special: false,
        away: cfbSide(awayName, la?.[2], statusWord(la?.[3])),
        home: cfbSide(homeName, lh?.[2], statusWord(lh?.[3])),
        joiner: m[3] === "At" ? "at" : "vs.",
        link: { href: `/stories/${p.slug}#${headingId(head)}`, label: `${conf} Title Game Uniforms` },
      });
      used = true;
    }
    if (used) guides.push({ slug: p.slug, title: p.title });
  }
  return { games, guides };
}

function headingId(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
}

/** Bowl and playoff games in the window, from the bowl data file. */
function cfbFromBowls(fri: string, mon: string): HubGame[] {
  return bowlGamesBetween(fri, mon).map((g) => {
    const s = (x: typeof g.awaySide): HubSide =>
      x
        ? { name: x.name, logo: x.logo, mono: x.logo ? undefined : x.mono, look: x.look, status: x.status, img: x.tile, href: x.href }
        : { name: "TBD", mono: "TBD" };
    return {
      id: `bowl-${g.slug}`,
      league: "CFB",
      date: g.date!,
      time: kickoffLabel(g),
      tv: g.tv ?? undefined,
      place: `${g.stadium}, ${g.city}`,
      label: g.isCfp ? g.roundLabel : g.name,
      special: g.isCfp,
      tag: g.isCfp ? "Playoff" : undefined,
      away: s(g.awaySide),
      home: s(g.homeSide),
      joiner: g.round === "cfp-first-round" ? "at" : "vs.",
      link: { href: `/bowl-games/${g.slug}`, label: `${g.name}: ${matchupTitle(g)}` },
    };
  });
}

// School schedule grids (same cell markup lib/myTeams.ts reads): any game in
// the window not already covered by a guide or the bowl file.
const CFB_CELL = /letter-spacing: 1px; opacity: 0\.8\d?;">([A-Z]{3}) (\d{1,2})[^<]*<\/div><div[^>]*>([^<]+)<\/div><div[^>]*>([^<]*)<\/div>/g;
const MON3 = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function cfbFromGrids(days: string[], year: number, taken: Set<string>): HubGame[] {
  const dir = path.join(process.cwd(), "content", "posts");
  type Row = { school: string; date: string; opp: string; home: boolean; look: string; starred: boolean };
  const rows: Row[] = [];
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith(`-uniform-schedule-${year}.md`));
  } catch {
    return [];
  }
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), "utf8");
    const head = text.slice(0, 1500);
    if (!/^league: "?college"?/m.test(head)) continue;
    const school = head.match(/^title: "(.+?) Uniform Schedule/m)?.[1];
    if (!school) continue;
    for (const m of text.matchAll(CFB_CELL)) {
      const mon = MON3.indexOf(m[1]) + 1;
      if (!mon) continue;
      const date = `${mon < 6 ? year + 1 : year}-${String(mon).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
      if (!days.includes(date)) continue;
      const opp = m[3].replace(/&amp;/g, "&").trim();
      // Placeholder cells ("American title game", "If they qualify") are not games.
      if (/^bye$/i.test(opp) || /title game|championship|bowl|tbd|tba/i.test(opp)) continue;
      const raw = m[4].trim();
      rows.push({
        school,
        date,
        opp: opp.replace(/^(vs\.?|at|@)\s+/i, "").replace(/\s*\(.*\)$/, "").trim(),
        home: !/^(at|@)\s/i.test(opp),
        look: raw.replace(/&#9733;|★/g, "").trim(),
        starred: /&#9733;|★/.test(raw),
      });
    }
  }
  const out: HubGame[] = [];
  const done = new Set<string>();
  for (const r of rows) {
    if (taken.has(r.school.toLowerCase()) || done.has(`${r.school}|${r.date}`)) continue;
    const other = rows.find((x) => x.date === r.date && x.school.toLowerCase() === r.opp.toLowerCase());
    done.add(`${r.school}|${r.date}`);
    if (other) done.add(`${other.school}|${other.date}`);
    const mk = (school: string, row?: Row): HubSide => {
      const look = row && row.look && !/^(tbd|tba)$|unrevealed|if they|to come/i.test(row.look) ? row.look : undefined;
      const lookText = look ? (/^\w+$/.test(look) ? `${look} jersey` : look) : undefined;
      return cfbSide(school, lookText, look ? (row!.starred ? "Confirmed" : "Expected") : undefined);
    };
    const homeRow = r.home ? r : other;
    const awayRow = r.home ? other : r;
    const homeName = r.home ? r.school : r.opp;
    const awayName = r.home ? r.opp : r.school;
    out.push({
      id: `cfb-${teamSlug(awayName)}-${teamSlug(homeName)}-${r.date}`,
      league: "CFB",
      date: r.date,
      special: false,
      away: mk(awayName, awayRow),
      home: mk(homeName, homeRow),
      joiner: "at",
      link: (() => {
        const t = cfbTeamBySchool(homeName) ?? cfbTeamBySchool(awayName);
        return t?.schedule ? { href: t.schedule, label: `${t.school} Uniform Schedule` } : undefined;
      })(),
    });
  }
  return out;
}

// ------------------------------------------------------------ NBA / NHL ----

type WinterRaw = { teams: Record<string, { name: string; league: "nba" | "nhl"; games: { d: string; o: string; a: string; h: number }[] }> };
const ESPN_NBA_TRI: Record<string, string> = { GS: "GSW", NY: "NYK", NO: "NOP", SA: "SAS", UTAH: "UTA", WSH: "WAS" };
const ESPN_NHL_TRI: Record<string, string> = { NJ: "NJD", SJ: "SJS", LA: "LAK", TB: "TBL" };
const TWO_WORD = ["Trail Blazers", "Red Wings", "Blue Jackets", "Maple Leafs", "Golden Knights"];
const nickOf = (name: string) => TWO_WORD.find((n) => name.endsWith(n)) ?? name.split(" ").slice(-1)[0];

function readJson<T>(rel: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), rel), "utf8")) as T;
  } catch {
    return null;
  }
}

/** Schedule post slug per club slug ("atlanta-hawks" -> "hawks-uniform-schedule-2026-27"). */
function winterPosts(): Map<string, string> {
  const out = new Map<string, string>();
  for (const p of getAllPosts()) {
    if (!p.slug.endsWith("-uniform-schedule-2026-27")) continue;
    for (const t of p.teams ?? []) out.set(t, p.slug);
  }
  return out;
}

/** "Association White" + tile -> "White jersey" (Jake: say the colour). */
function nbaWords(call: string, tile: string): string {
  const color = tile ? NBA_TILE_COLORS[tile.split("/").pop() ?? ""] : undefined;
  if (!color) return call;
  const kind = /specter/i.test(call) ? " Specter" : /city/i.test(call) ? " City Edition" : /classic/i.test(call) ? " Classic" : "";
  return `${color}${kind} jersey`;
}

function buildNba(days: string[]) {
  const lines = (() => {
    try {
      return fs.readFileSync(path.join(process.cwd(), "scripts/data/nba-schedule-2026-27.txt"), "utf8").trim().split("\n");
    } catch {
      return [];
    }
  })();
  const ann = readJson<Record<string, { games: Record<string, string> }>>("scripts/data/nba-announced-uniforms-2026-27.json") ?? {};
  const grades = readJson<Record<string, string>>("scripts/data/nba-matchup-grades-2026-27.json") ?? {};
  const worn = readJson<{ games: Record<string, { confirmed?: boolean; away?: { call?: string }; home?: { call?: string }; score?: { away: number; home: number } }> }>("scripts/data/nba-worn-2026-27.json")?.games ?? {};
  const cup = readJson<{ quarterfinals?: Record<string, string>; semifinals?: Record<string, string> | string }>("scripts/data/nba-cup-2026-27.json") ?? {};
  const winter = readJson<WinterRaw>("content/data/winter-schedules.json");
  const posts = winterPosts();
  // Tricode -> club name, from the fixture file's own opponent names.
  const triName = new Map<string, string>();
  for (const t of Object.values(winter?.teams ?? {})) {
    if (t.league !== "nba") continue;
    for (const g of t.games) triName.set(ESPN_NBA_TRI[g.a] ?? g.a, g.o);
  }
  const knock: Record<string, string> = { ...(cup.quarterfinals ?? {}), ...(typeof cup.semifinals === "object" ? cup.semifinals : {}) };

  const special: HubGame[] = [];
  const rest: HubGame[] = [];
  for (const l of lines) {
    const [d, a, h] = l.split("|");
    if (!days.includes(d)) continue;
    const w = worn[`${d} ${a}@${h}`];
    const side = (tri: string, isHome: boolean): HubSide => {
      const name = triName.get(tri) ?? tri;
      const wornCall = w?.confirmed ? (isHome ? w.home?.call : w.away?.call) : undefined;
      const call = wornCall ?? ann[tri]?.games?.[d];
      const tile = nbaTile(tri, call);
      return {
        name: nickOf(name),
        logo: (TEAM_LOGOS as Record<string, string>)[name],
        look: call ? nbaWords(call, tile) : undefined,
        status: call ? (wornCall ? "Worn" : "Scheduled") : undefined,
        img: tile || undefined,
        href: posts.get(teamSlug(name)) ? `/stories/${posts.get(teamSlug(name))}` : undefined,
      };
    };
    const away = side(a, false);
    const home = side(h, true);
    const ko = knock[`${d}|${a}|${h}`];
    const calls = `${ann[a]?.games?.[d] ?? ""} ${ann[h]?.games?.[d] ?? ""}`;
    const sp = /city|classic|specter/i.test(calls);
    const tag = ko ? "NBA Cup" : sp ? (/specter/i.test(calls) ? "Specter Edition" : /classic/i.test(calls) ? "Classic Edition" : "City Edition") : undefined;
    const g: HubGame = {
      id: `nba-${d}-${a}-${h}`.toLowerCase(),
      league: "NBA",
      date: d,
      label: ko ? `NBA Cup ${typeof cup.semifinals === "object" && `${d}|${a}|${h}` in cup.semifinals ? "Semifinal" : "Quarterfinal"}, ${ko}` : undefined,
      special: Boolean(tag),
      tag,
      grade: grades[`${d}|${a}|${h}`],
      away,
      home,
      joiner: "at",
      link: home.href ? { href: home.href, label: `${home.name} Uniform Schedule` } : undefined,
      score: w?.score ? `${away.name} ${w.score.away}, ${home.name} ${w.score.home}` : undefined,
    };
    (tag ? special : rest).push(g);
  }
  return { special, rest };
}

type NhlTeamRow = { name: string; short: string; key: string; slug: string; post: string; homeLabel: string };
type NhlWords = { home: string; road: string; calls?: Record<string, string>; sweaters?: Record<string, { phrase: string }> };

function buildNhl(days: string[]) {
  const winter = readJson<WinterRaw>("content/data/winter-schedules.json");
  const teams = readJson<{ teams: Record<string, NhlTeamRow> }>("content/data/nhl-teams.json")?.teams ?? {};
  const log = readJson<{ games: Record<string, { confirmed?: boolean; note?: string; home?: { call?: string; image?: string }; away?: { call?: string; image?: string } }>; matchupGrades?: Record<string, string> }>("scripts/data/nhl-game-log-2026-27.json");
  const words = readJson<{ teams: Record<string, NhlWords> }>("scripts/data/nhl-sweater-words-2026-27.json")?.teams ?? {};
  const bySlug = new Map(Object.entries(teams).map(([tri, t]) => [t.slug, { tri, ...t }]));
  const special: HubGame[] = [];
  const rest: HubGame[] = [];
  for (const [slug, t] of Object.entries(winter?.teams ?? {})) {
    if (t.league !== "nhl") continue;
    const home = bySlug.get(slug);
    if (!home) continue;
    for (const g of t.games) {
      if (g.h !== 1 || !days.includes(g.d)) continue;
      const awayTri = ESPN_NHL_TRI[g.a] ?? g.a;
      const away = teams[awayTri] ? { tri: awayTri, ...teams[awayTri] } : undefined;
      const entry = log?.games?.[`${g.d} ${awayTri}@${home.tri}`];
      const sideOf = (row: typeof home | undefined, isHome: boolean, fallbackName: string): { side: HubSide; call: string; sp: boolean } => {
        if (!row) return { side: { name: nickOf(fallbackName), mono: monogram(fallbackName) }, call: "", sp: false };
        const s = isHome ? entry?.home : entry?.away;
        const call = s?.call;
        const w = words[row.tri];
        const id = call ? w?.calls?.[call.replace(/ Debut$/, "")] : undefined;
        const phrase = !call
          ? isHome ? w?.home : w?.road
          : id === "home" ? w?.home : id === "road" ? w?.road : id ? w?.sweaters?.[id]?.phrase : call;
        const sp = Boolean(call) && id !== "home" && id !== "road";
        const remix = /remix/i.test(call ?? "");
        const img = s?.image ?? (sp ? (remix ? `/images/posts/nhl-daily-tracker/${row.key}-remix.jpg` : undefined) : `/images/posts/nhl-daily-tracker/${row.key}-${isHome || id === "home" ? "home" : "road"}.jpg`);
        return {
          side: {
            name: row.short,
            logo: (TEAM_LOGOS as Record<string, string>)[row.name],
            look: cap(phrase ?? (isHome ? row.homeLabel : "Road White")),
            status: entry?.confirmed ? "Worn" : call ? "Scheduled" : "Expected",
            img,
            cover: remix && !s?.image,
            href: `/stories/${row.post}`,
          },
          call: call ?? (isHome ? row.homeLabel : "Road White"),
          sp,
        };
      };
      const h = sideOf(home, true, t.name);
      const a = sideOf(away, false, g.o);
      const isSp = h.sp || a.sp;
      const callName = (entry?.home?.call ?? entry?.away?.call ?? "").replace(/ Debut$/, "");
      const grade = away ? log?.matchupGrades?.[`${awayTri} ${a.call} @ ${home.tri} ${h.call}`] : undefined;
      const hg: HubGame = {
        id: `nhl-${g.d}-${awayTri}-${home.tri}`.toLowerCase(),
        league: "NHL",
        date: g.d,
        place: t.name.replace(` ${nickOf(t.name)}`, ""),
        special: isSp,
        tag: isSp ? callName || "Special Sweater" : undefined,
        grade,
        away: a.side,
        home: h.side,
        joiner: "at",
        link: { href: `/stories/${home.post}`, label: `${home.short} Uniform Schedule` },
      };
      (isSp ? special : rest).push(hg);
    }
  }
  const byDate = (x: HubGame, y: HubGame) => x.date.localeCompare(y.date) || x.home.name.localeCompare(y.home.name);
  return { special: special.sort(byDate), rest: rest.sort(byDate) };
}

// ---------------------------------------------------------------- build ----

export function buildWeekendHub(now = new Date()): WeekendHub {
  const { fri, mon, days } = weekendWindow(now);
  const year = Number(fri.slice(0, 4));
  // College football's season year is the fall it starts in.
  const cfbYear = Number(fri.slice(5, 7)) < 6 ? year - 1 : year;
  const nfl = buildNfl(fri, mon);
  const guides = cfbFromGuides(days, cfbYear);
  const bowls = cfbFromBowls(fri, mon);
  const taken = new Set<string>();
  for (const g of [...guides.games, ...bowls]) {
    taken.add(g.away.name.toLowerCase());
    taken.add(g.home.name.toLowerCase());
  }
  const grids = cfbFromGrids(days, cfbYear, taken);
  const cfbGames = [...guides.games, ...bowls, ...grids].sort(
    (a, b) => a.date.localeCompare(b.date) || timeVal(a.time) - timeVal(b.time),
  );
  const nba = buildNba(days);
  const nhl = buildNhl(days);

  // Best-looking games: only games we have graded, best grade first, special
  // looks breaking ties. No grade, no slot.
  const graded = [...nfl.games, ...nba.special, ...nba.rest, ...nhl.special, ...nhl.rest].filter((g) => g.grade);
  const featured = graded
    .sort((a, b) => gradeRank(a.grade) - gradeRank(b.grade) || Number(b.special) - Number(a.special) || a.date.localeCompare(b.date))
    .slice(0, 4);

  return {
    fri,
    mon,
    days,
    rangeLabel: rangeLabel(fri, mon),
    year,
    nfl,
    cfb: { games: cfbGames, guides: guides.guides },
    nba,
    nhl,
    featured,
  };
}

/** Every team on the weekend's slate, per league, for Find Your Team. */
export function weekendTeams(hub: WeekendHub): { league: HubLeague; name: string; logo?: string; mono?: string; anchor: string }[] {
  const out: { league: HubLeague; name: string; logo?: string; mono?: string; anchor: string }[] = [];
  const all = [...hub.nfl.games, ...hub.cfb.games, ...hub.nba.special, ...hub.nba.rest, ...hub.nhl.special, ...hub.nhl.rest];
  for (const g of all) {
    for (const s of [g.away, g.home]) {
      if (s.name === "TBD" || out.some((o) => o.league === g.league && o.name === s.name)) continue;
      out.push({ league: g.league, name: s.name, logo: s.logo, mono: s.mono, anchor: g.id });
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
