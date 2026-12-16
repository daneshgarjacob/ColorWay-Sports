// Pulls all 30 NBA rosters (plus each player's 2026-27 per-game numbers) from
// ESPN's public JSON endpoints and writes content/data/nba-rosters-2026-27.json,
// which the /nba-expansion-draft simulator reads at build time.
//
// Fetched once and committed rather than called at build time, same reason as
// scripts/fetch-winter-schedules.mjs: a build that depends on a live third-party
// API fails when that API has a bad day. No headshots: names and numbers only.
//
// Re-run when rosters move (trades, signings, waivers):
//   node scripts/fetch-nba-rosters.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "content/data/nba-rosters-2026-27.json");

const SEASON = 2027; // ESPN labels a season by the year it ends
const slugify = (s) => s.toLowerCase().replace(/\./g, "").replace(/\s+/g, "-");

const json = async (url, tries = 3) => {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return await r.json();
    } catch (e) {
      if (i >= tries - 1) throw e;
      await new Promise((res) => setTimeout(res, 600 * (i + 1)));
    }
  }
};

// Run async jobs with a small concurrency cap so we are polite to ESPN.
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    })
  );
  return out;
}

async function nbaTeams() {
  // The /teams list endpoint pages at 13 and ignores ?limit, so walk the ids.
  const out = [];
  for (let id = 1; id <= 32; id++) {
    try {
      const d = await json(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/${id}`, 1);
      const t = d?.team;
      if (t?.displayName && !t.isAllStar) out.push({ id, name: t.displayName });
    } catch { /* id gaps are expected */ }
  }
  return out;
}

const r1 = (n) => Math.round(n * 10) / 10;

// Per-game lines for this season and last. A player traded mid-season has one
// row per team plus a "Totals" row; use the Totals row when ESPN gives one,
// otherwise combine the team rows weighted by games played.
function lineFor(cat, year) {
  const ix = (n) => cat.names.indexOf(n);
  const all = (cat.statistics ?? []).filter((s) => s.season?.year === year);
  if (!all.length) return null;
  const totals = all.filter((s) => s.teamId == null || /total/i.test(String(s.teamSlug ?? "")));
  const rows = totals.length ? totals.slice(0, 1) : all;
  let gp = 0, min = 0, pts = 0, reb = 0, ast = 0;
  for (const s of rows) {
    const v = (n) => Number(s.stats[ix(n)]) || 0;
    const g = v("gamesPlayed");
    gp += g;
    min += g * v("avgMinutes");
    pts += g * v("avgPoints");
    reb += g * v("avgRebounds");
    ast += g * v("avgAssists");
  }
  if (!gp) return { gp: 0 };
  return { gp, min: r1(min / gp), pts: r1(pts / gp), reb: r1(reb / gp), ast: r1(ast / gp) };
}

async function seasonLines(athleteId) {
  try {
    const d = await json(`https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/${athleteId}/stats`);
    const cat = (d.categories ?? []).find((c) => c.name === "averages");
    if (!cat) return { now: null, last: null };
    return { now: lineFor(cat, SEASON), last: lineFor(cat, SEASON - 1) };
  } catch (e) {
    // Rookies who have not appeared yet have no stats page at all (404).
    console.warn(`    no stats for ${athleteId}: ${e.message}`);
    return { now: null, last: null };
  }
}

const teams = await nbaTeams();
console.log(`NBA: ${teams.length} clubs`);

const data = { season: "2026-27", fetched: new Date().toISOString().slice(0, 10), source: "ESPN", teams: [] };

for (const t of teams) {
  const d = await json(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/${t.id}/roster`);
  const athletes = (d.athletes ?? []).flatMap((a) => (a.items ? a.items : [a]));
  // ESPN also lists the All-Star "East" and "West" sides under ids 31-32 with
  // isAllStar unset; they come back with no roster, so drop any empty club.
  if (athletes.length === 0) { console.log(`  ${t.name.padEnd(26)}   skipped, no roster`); continue; }
  const players = await mapLimit(athletes, 8, async (a) => {
    const { now, last } = await seasonLines(a.id);
    const p = {
      id: String(a.id),
      name: a.fullName ?? a.displayName ?? "",
      position: a.position?.abbreviation ?? "",
      age: typeof a.age === "number" ? a.age : null,
      jersey: a.jersey ?? null,
    };
    // This season's line sits on the player; last season's (2025-26) under `last`,
    // used by the simulator to steady small samples (injuries, rookies).
    Object.assign(p, now ?? { gp: 0 });
    if (last && last.gp) p.last = last;
    return p;
  });
  const slug = slugify(t.name);
  data.teams.push({ slug, name: t.name, espnId: t.id, players });
  console.log(`  ${t.name.padEnd(26)} ${String(players.length).padStart(3)} players`);
}

data.teams.sort((a, b) => a.name.localeCompare(b.name));
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(data, null, 1));
const total = data.teams.reduce((n, t) => n + t.players.length, 0);
console.log(`\nwrote ${OUT}: ${data.teams.length} clubs, ${total} players`);
