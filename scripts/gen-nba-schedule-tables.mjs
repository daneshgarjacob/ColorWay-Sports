#!/usr/bin/env node
// Inserts the game-by-game jersey schedule into all 30 NBA team schedule posts,
// replacing the "Filling in from October 2026" placeholder box. Sibling of
// gen-nhl-schedule-tables.mjs.
//
//   node scripts/gen-nba-schedule-tables.mjs
//
// Source: scripts/data/nba-schedule-2026-27.txt — a snapshot of the NBA's own
// scheduleLeagueV2_1.json (cdn.nba.com blocks curl; the snapshot was pulled
// through a real browser). 80 games per team as first published; on 11/29 the
// league dated the NBA Cup quarterfinals and the 22 other clubs' two December
// games (scripts/data/nba-cup-2026-27.json), so clubs now have 81 or 82. The
// quarterfinal clubs' 82nd game is added when the league dates it.
//
// Expected calls are the traditional defaults, NOT league rules (the NBA lets
// clubs dress from the full wardrobe game by game): Association white at home,
// Icon Edition on the road. The in-season pass flips rows to what was worn.
//
// When a club publishes its own uniform schedule, its calls go in
// scripts/data/nba-announced-uniforms-2026-27.json (keyed by tricode, dates
// ISO). Those rows read "Announced"; that club's rows it left off read
// "Not Yet Announced" instead of guessing a default. A club entry with
// "partial": true only names some nights (e.g. a Classic Edition list): its
// other rows keep the Expected defaults instead of turning TBA.
//
// Played games: scripts/data/nba-worn-2026-27.json (written nightly by
// scripts/nba-worn-log.mjs, confirmed from photos by hand). A game with a final
// score there renders as played: the jersey worn plus W/L and the score.
// Confirmed rows read "Worn"; a worn call that differs from the announced one
// reads "Changed" with the scheduled call shown; unconfirmed rows read "Final"
// and keep the announced call until someone has seen the photos.

import fs from "node:fs";

const TEAMS = {
  "76ers": "PHI", "bucks": "MIL", "bulls": "CHI", "cavaliers": "CLE", "celtics": "BOS",
  "clippers": "LAC", "grizzlies": "MEM", "hawks": "ATL", "hornets": "CHA", "knicks": "NYK",
  "lakers": "LAL", "mavericks": "DAL", "miami-heat": "MIA", "nets": "BKN", "nuggets": "DEN",
  "oklahoma-city-thunder": "OKC", "orlando-magic": "ORL", "pacers": "IND", "pelicans": "NOP",
  "pistons": "DET", "raptors": "TOR", "rockets": "HOU", "sacramento-kings": "SAC",
  "spurs": "SAS", "suns": "PHX", "timberwolves": "MIN", "trail-blazers": "POR",
  "utah-jazz": "UTA", "warriors": "GSW", "wizards": "WAS",
};
const NAME = {
  ATL: "Hawks", BOS: "Celtics", BKN: "Nets", CHA: "Hornets", CHI: "Bulls", CLE: "Cavaliers",
  DAL: "Mavericks", DEN: "Nuggets", DET: "Pistons", GSW: "Warriors", HOU: "Rockets",
  IND: "Pacers", LAC: "Clippers", LAL: "Lakers", MEM: "Grizzlies", MIA: "Heat", MIL: "Bucks",
  MIN: "Timberwolves", NOP: "Pelicans", NYK: "Knicks", OKC: "Thunder", ORL: "Magic",
  PHI: "76ers", PHX: "Suns", POR: "Trail Blazers", SAC: "Kings", SAS: "Spurs",
  TOR: "Raptors", UTA: "Jazz", WAS: "Wizards",
};
const SHORT = Object.fromEntries(Object.entries(TEAMS).map(([slug, tri]) => [tri, NAME[tri]]));

const MONTH_NAME = ["", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const MON_ABBR = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const games = fs.readFileSync("scripts/data/nba-schedule-2026-27.txt", "utf8")
  .trim().split("\n").map((l) => { const [d, a, h] = l.split("|"); return { d, a, h }; });

const ANNOUNCED = JSON.parse(fs.readFileSync("scripts/data/nba-announced-uniforms-2026-27.json", "utf8"));
const WORN = fs.existsSync("scripts/data/nba-worn-2026-27.json")
  ? JSON.parse(fs.readFileSync("scripts/data/nba-worn-2026-27.json", "utf8")).games
  : {};

const CUP = JSON.parse(fs.readFileSync("scripts/data/nba-cup-2026-27.json", "utf8"));
const SEMIS = typeof CUP.semifinals === "object" ? CUP.semifinals : {};
const CUP_ADDED = new Set([...Object.keys(CUP.quarterfinals), ...Object.keys(SEMIS)].map((k) => k.split("|")[0]).concat(CUP.nonKnockoutGames));
const KO_KEYS = new Set([...Object.keys(CUP.quarterfinals), ...Object.keys(SEMIS), ...(CUP.quarterfinalLoserGames || [])]);
const TODAY = process.argv.slice(2).find((a, i, xs) => xs[i - 1] === "--date")
  || new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

const STATUS_COLOR = { Announced: "#2f6bed", Worn: "#1a8f4c", Changed: "#c8102e" };

const row = (dateTxt, ha, opp, call, status = "Expected", result = "") =>
  `<div style="display: flex; align-items: baseline; gap: 10px; padding: 7px 4px; border-bottom: 1px solid #eef0f4; font-size: 0.85em;"><span style="flex: 0 0 92px; color: #8892a0; font-weight: 700; font-size: 0.85em;">${dateTxt}</span><span style="flex: 1 1 auto; color: #14284b; font-weight: 700;">${ha} ${opp}${result ? ` <span style="color: #5b6474; font-weight: 600; font-size: 0.9em; white-space: nowrap;">${result}</span>` : ""}</span><span style="flex: 0 0 auto; font-weight: 800; font-size: 0.85em; text-align: right; color: ${status === "TBA" ? "#8892a0" : "#14284b"};">${call}</span><span style="flex: 0 0 74px; text-align: right; color: ${STATUS_COLOR[status] || "#8892a0"}; font-weight: 700; font-size: 0.85em;">${status}</span></div>`;

// A played game from the worn log, or null if the game has no final yet.
function playedRow(g, tri, dateTxt, ha, opp) {
  const w = WORN[`${g.d} ${g.a}@${g.h}`];
  if (!w || !w.score) return null;
  const home = g.h === tri;
  const mine = home ? w.score.home : w.score.away;
  const theirs = home ? w.score.away : w.score.home;
  const result = `${mine > theirs ? "W" : "L"} ${mine}-${theirs}${w.ot ? " (OT)" : ""}`;
  const scheduled = ANNOUNCED[tri]?.games[g.d] || (home ? "Association White" : "Icon Edition");
  const side = (home ? w.home : w.away) || {};
  const worn = side.call || scheduled;
  if (!w.confirmed) return row(dateTxt, ha, opp, scheduled, "Final", result);
  const label = side.detail ? `${worn} (${side.detail})` : worn;
  if (worn !== scheduled) {
    return row(dateTxt, ha, opp, `${label} <span style="color: #8892a0; font-weight: 600;">(sched. ${scheduled.replace(" Edition", "")})</span>`, "Changed", result);
  }
  return row(dateTxt, ha, opp, label, "Worn", result);
}

const monthHead = (name) =>
  `<p style="margin: 16px 0 4px; font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1.6px; color: #2f6bed;">${name}</p>`;

let done = 0;
for (const [slug, tri] of Object.entries(TEAMS)) {
  const path = `content/posts/${slug}-uniform-schedule-2026-27.md`;
  if (!fs.existsSync(path)) { console.error(`✗ ${slug}: no post`); process.exitCode = 1; continue; }

  const mine = games.filter((g) => g.a === tri || g.h === tri)
    .sort((x, y) => x.d.localeCompare(y.d));
  if (mine.length < 80 || mine.length > 82) { console.error(`✗ ${slug}: ${mine.length} games (expected 80-82)`); process.exitCode = 1; continue; }

  const ann = ANNOUNCED[tri];
  let body = "", lastMonth = "";
  for (const g of mine) {
    const [y, m, d] = g.d.split("-").map(Number);
    const monthLabel = `${MONTH_NAME[m]} ${y}`;
    if (monthLabel !== lastMonth) { body += monthHead(monthLabel); lastMonth = monthLabel; }
    const home = g.h === tri;
    const opp = SHORT[home ? g.a : g.h];
    const ha = home ? "vs" : "at";
    const played = playedRow(g, tri, `${MON_ABBR[m]} ${d}`, ha, opp);
    if (played) body += played;
    else if (ann && ann.games[g.d]) body += row(`${MON_ABBR[m]} ${d}`, ha, opp, ann.games[g.d], "Announced");
    else if (ann && !ann.partial) body += row(`${MON_ABBR[m]} ${d}`, ha, opp, "Not Yet Announced", "TBA");
    else {
      // The default home white can't be right when the visitor has already
      // announced white for that night (10/17: Bucks at Wizards, Pacers at
      // Pelicans on opening Wednesday). Then the home club needs a color.
      const oppAnn = ANNOUNCED[home ? g.a : g.h];
      const oppWhite = oppAnn && /white|association/i.test(oppAnn.games[g.d] || "");
      body += row(`${MON_ABBR[m]} ${d}`, ha, opp, home ? (oppWhite ? "Color Jersey (TBA)" : "Association White") : "Icon Edition");
    }
  }

  const short = NAME[tri];
  let note = `Expected calls are the traditional defaults, the Association white at home and the Icon color on the road, not league rules: the NBA lets clubs dress from the full wardrobe game by game, and Statement, City and Classic nights are slotted in as the ${short} announce them.`;
  if (ann && ann.partial) {
    const n = Object.keys(ann.games).length;
    note = `${ann.label || "Announced"} rows come from the ${short}' own ${ann.what || "uniform schedule"}, published ${ann.announced}: ${n} dated games. Every other row is an Expected call, the traditional default of the Association white at home and the Icon color on the road, not a league rule, and flips as the ${short} announce more nights.`;
  } else if (ann) {
    const tally = {};
    const orig = mine.filter((g) => !CUP_ADDED.has(g.d));
    for (const g of orig) if (ann.games[g.d]) tally[ann.games[g.d]] = (tally[ann.games[g.d]] || 0) + 1;
    const n = orig.filter((g) => ann.games[g.d]).length;
    const parts = Object.entries(tally).sort((x, y) => y[1] - x[1]).map(([call, c]) => `${c} ${call.replace(" White", "")}`);
    note = `Announced rows come from ${ann.what || `the ${short}' own uniform schedule`}, published ${ann.announced}: ${n} of ${orig.length} dated games, ${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}.` + (orig.length > n ? ` The ${orig.length - n} rows marked TBA were left off it, and we fill them in as the ${short} name them.` : "");
    const added = mine.filter((g) => CUP_ADDED.has(g.d));
    if (added.length) {
      const pend = added.filter((g) => !ann.games[g.d]).length;
      const ko = added.map((g) => `${g.d}|${g.a}|${g.h}`);
      const what = added.length === 1 ? "The NBA Cup quarterfinal was"
        : ko.some((k) => k in SEMIS) ? "The NBA Cup quarterfinal and semifinal were"
        : ko.some((k) => k in CUP.quarterfinals) && ko.every((k) => KO_KEYS.has(k)) ? "The NBA Cup quarterfinal and the game against another quarterfinal loser were"
        : `The ${added.length === 2 ? "two" : added.length} December games after NBA Cup group play were`;
      note += ` ${what} added by the league after group play ended November 27${pend ? `; ${pend === added.length ? (pend === 1 ? "its jersey call is" : "their jersey calls are") : `${pend} jersey ${pend === 1 ? "call is" : "calls are"}`} not posted yet (TBA)` : `, with the league's posted jersey ${added.length === 1 ? "call" : "calls"}`}.`;
    }
  }
  const table = `<!-- nba-game-log:start -->
<div style="margin: 1.5em 0; background: #ffffff; border: 1px solid #e3e7ec; border-radius: 14px; padding: 8px 18px 14px;"><p style="margin: 10px 0 2px; font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1.6px; color: #5b6474;">The Game-by-Game Jersey Schedule</p>${body}<p style="font-size: 0.75em; color: #8892a0; margin: 12px 0 2px; line-height: 1.5;">${note} Played rows show the final score and the jersey actually worn, marked Worn once we have seen it in the game photos (updated the morning after); Changed means the ${short} wore something other than the announced call.${mine.length < 82 ? ` The ${short}' ${mine.length === 81 ? "82nd game depends" : "last games depend"} on the NBA Cup knockout round and ${mine.length === 81 ? "is" : "are"} added when the league dates ${mine.length === 81 ? "it" : "them"}.` : ""}</p></div>
<!-- nba-game-log:end -->`;

  let s = fs.readFileSync(path, "utf8");
  const boxRe = /<div style="margin: 1\.5em 0; padding: 1\.5em; background: #f5f7fa; border: 1px solid #e3e6ec; border-radius: 12px;">\s*\n<p[^>]*>Filling in from October 2026<\/p>\s*\n<p[^>]*>[^<]*<\/p>\s*\n<\/div>/;
  if (s.includes("<!-- nba-game-log:start -->")) {
    s = s.replace(/<!-- nba-game-log:start -->[\s\S]*?<!-- nba-game-log:end -->/, table);
  } else if (boxRe.test(s)) {
    s = s.replace(boxRe, table);
  } else {
    console.error(`✗ ${slug}: placeholder box not matched`); process.exitCode = 1; continue;
  }
  if (s === fs.readFileSync(path, "utf8")) continue;
  s = s.replace(/^updatedDate:\s*['"]?\d{4}-\d{2}-\d{2}['"]?\s*$/m, `updatedDate: "${TODAY}"`);
  fs.writeFileSync(path, s);
  done++;
  console.log(`✓ ${slug}: ${mine.length} games (${mine.filter((g) => g.h === tri).length} home)`);
}
console.log(`${done}/30 posts updated`);
