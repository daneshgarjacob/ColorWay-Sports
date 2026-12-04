#!/usr/bin/env node
// Guard: every place the site shows a jersey photo for a game must find one,
// and the one it finds must be the jersey the label names. Added 12/3/2026
// after the weekend hub showed the Buccaneers' logo for Sunday: the label
// "White 1976 Throwback" tied between buccaneers-white-road.jpg and
// buccaneers-white-76.jpg, so the matcher in lib/nflTrackerTeamIndex.ts
// returned nothing. Checks, through the site's own code (not a copy of it):
//   NFL   every team, every week of 2026 (buildNflTeamIndex -> game.img). Feeds
//         the team calendar, the schedule page's "next game" box, My Teams /
//         Tonight cards, the week board and the weekend hub.
//   Hub   every side of this weekend's /weekend page: NFL, college, NBA, NHL.
//   Cards the homepage My Teams / Tonight cards and team pages: each NFL, NBA
//         and NHL club's games in the next 7 days (getMyTeamCards).
//   Paths every image path found must exist in public/.
// (The This Week strips and the NBA "next game" box show words, no photo.)
//
// Fails (exit 1) on: a suspected wrong jersey, a broken image path, or a miss
// where the club HAS a photo in the label's color or name (the Bucs case: fix
// it with a verified alias in NAMED_SPECIAL_PHOTOS). Other misses, where we own
// no photo of that jersey, are warnings: a wrong jersey is worse than none, so
// those stay on the logo. Jerseys known to have no photo go in KNOWN_GAPS.
// Runs in prebuild.
//   node scripts/check-jersey-images.mjs            this weekend, today's cards
//   node scripts/check-jersey-images.mjs --date 2026-12-12 --all
//   --all lists the known gaps too; --strict fails on every unknown miss.
import fs from "node:fs";
import path from "node:path";
import { createJiti } from "jiti";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
process.chdir(root);
const jiti = createJiti(import.meta.url, { alias: { "@/": `${root}/` } });
const args = process.argv.slice(2);
const dateArg = args.includes("--date") ? args[args.indexOf("--date") + 1] : null;
const showAll = args.includes("--all");
const strict = args.includes("--strict");
// Noon ET on the given day, so "today" and the weekend window match that day.
const now = dateArg ? new Date(`${dateArg}T17:00:00Z`) : new Date();

const { buildNflTeamIndex, NAMED_SPECIAL_PHOTOS } = await jiti.import("@/lib/nflTrackerTeamIndex.ts");
const { nflTrackerCards } = await jiti.import("@/lib/nflTrackerCards.ts");
const { buildWeekendHub } = await jiti.import("@/lib/weekendHub.ts");
const { getMyTeamCards } = await jiti.import("@/lib/myTeams.ts");
const { cfbTeamBySchool } = await jiti.import("@/lib/cfbTeams.ts");

// Jerseys we have no photo of: [league, team, label pattern, why]. Remove a
// line once a real photo is in place.
const KNOWN_GAPS = [
  ["NFL", "Bears", /1936/i, "no 1936 Classic throwback photo"],
  ["NFL", "49ers", /red 1994/i, "no red 1994 throwback photo"],
  ["NFL", "Patriots", /nor.?easter/i, "no Nor'easter photo"],
  ["NFL", "Titans", /music city/i, "no Music City Rivalries photo (titans-navy-alternate is the old navy)"],
  ["NHL", "Kraken", /black|third|alternate/i, "no black third sweater tile"],
  ["NBA", "*", /specter/i, "no Specter Edition tiles"],
];
const knownGap = (league, team, label) =>
  KNOWN_GAPS.find(([l, t, re]) => l === league && (t === "*" || t === team) && re.test(label ?? ""));

const misses = [];
const wrong = [];
const broken = [];
const seen = new Set();
const counts = {};
const count = (k) => (counts[k] = (counts[k] ?? 0) + 1);

function checkPath(where, img) {
  if (!img || /^https?:/.test(img)) return;
  const file = path.join(root, "public", decodeURI(img.split("?")[0]));
  if (!fs.existsSync(file)) broken.push(`${where}: ${img} does not exist`);
}
function miss(league, team, where, label, shows, fixable) {
  const key = `${league}|${team}|${where}|${label}`;
  if (seen.has(key)) return;
  seen.add(key);
  const gap = knownGap(league, team, label);
  misses.push({ league, team, where, label: label ?? "(no look)", shows, gap: gap?.[3], fixable: fixable && !gap });
}

// ------------------------------------------------------- NFL: every week ----
// Color families, as COLOR_WORDS in lib/nflTrackerTeamIndex.ts.
const FAMILY = {
  white: "white", black: "black", red: "red", scarlet: "red", cardinal: "red", crimson: "red", maroon: "red", burgundy: "red",
  blue: "blue", royal: "blue", navy: "navy", powder: "powder", purple: "purple", gold: "gold", yellow: "gold",
  green: "green", kelly: "green", orange: "orange", silver: "silver", gray: "silver", grey: "silver", teal: "teal", aqua: "teal", brown: "brown",
};
const fam = (w) => FAMILY[w];
// Words that make a label a one-off jersey: it must not land on a plain photo.
const SPECIAL = /^(throwback|alternate|alt|\d{4}|\d{2}s|classic|legacy|heritage|rush|rivalries|tribute|anniversary|creamsicle)$/;
// Words a plain photo name may carry besides colors.
const PLAIN_FILE = new Set(["home", "road", "primary"]);
// Words a plain label may carry besides colors ("All White", "Black on Black").
const PLAIN_LABEL = new Set(["all", "on", "primary", "jersey"]);
const words = (s) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const jerseyPart = (label) => label.split("·")[0].split(" / ")[0].replace(/\((announced|confirmed)\)/i, "");

const nfl = buildNflTeamIndex();
const allFiles = fs.readdirSync(path.join(root, "public/images/posts/nfl-tracker-jerseys")).filter((f) => !/-cut\.webp$/i.test(f));
for (const t of nfl) {
  const prefix = `${t.nickname.toLowerCase()}-`;
  const mine = allFiles.filter((f) => f.startsWith(prefix)).map((f) => ({ f, w: f.slice(prefix.length).replace(/\.\w+$/, "").split("-") }));
  for (const g of t.games) {
    if (g.bye) continue;
    count("NFL calendar");
    const where = `Week ${g.week} ${g.matchup}`;
    const lw = words(jerseyPart(g.uniform));
    const lColors = new Set(lw.map(fam).filter(Boolean));
    const lNames = lw.filter((w) => !fam(w) && !PLAIN_LABEL.has(w) && w !== "jersey");
    if (!g.img) {
      // Fixable: the club owns a photo whose name carries one of the label's
      // words ("76" for "1976"), or whose colors are all the label's colors.
      const fixable = mine.some(({ w }) => {
        const wc = w.map(fam).filter(Boolean);
        return lNames.some((n) => w.some((x) => x.length > 1 && !fam(x) && (x === n || (/^\d+$/.test(x) && n.endsWith(x))))) ||
          (wc.length > 0 && wc.every((c) => lColors.has(c)));
      });
      miss("NFL", t.nickname, where, g.uniform, "no photo (logo)", fixable);
      continue;
    }
    checkPath(`NFL ${t.nickname} ${where}`, g.img);
    // A logged game shows its tracker card's photo: what the club actually wore.
    const card = nflTrackerCards().find((c) => c.week === g.week && (c.away === t.name || c.home === t.name));
    if (card?.sides[card.away === t.name ? 0 : 1]?.img) continue;
    const file = g.img.split("/").pop();
    // A verified alias in NAMED_SPECIAL_PHOTOS is the answer by definition.
    if (NAMED_SPECIAL_PHOTOS.some(([n, re, f]) => n === t.nickname.toLowerCase() && f === file && re.test(g.uniform.toLowerCase()))) continue;
    const fw = file.replace(/\.\w+$/, "").split("-").slice(1);
    const fColors = new Set(fw.map(fam).filter(Boolean));
    const fPlain = fw.every((w) => fam(w) || PLAIN_FILE.has(w));
    const lPlain = lw.every((w) => fam(w) || PLAIN_LABEL.has(w));
    const msg = (why) => wrong.push(`NFL ${t.nickname} ${where}: "${g.uniform}" -> ${file} (${why})`);
    if (lw.some((w) => SPECIAL.test(w)) && fPlain) msg("label names a special, photo is the plain jersey");
    if (lColors.size && fColors.size && ![...fColors].some((c) => lColors.has(c))) msg("different color");
    // A plain color label that picked a special while the plain photo exists.
    if (lPlain && !fPlain && mine.some(({ w }) => w.every((x) => fam(x) || PLAIN_FILE.has(x)) && w.some((x) => fColors.has(fam(x)))))
      msg("plain label, special photo, plain photo exists");
  }
}

// --------------------------------------------- weekend hub, all leagues ----
const hub = buildWeekendHub(now);
const hubGames = [...hub.nfl.games, ...hub.cfb.games, ...hub.nba.special, ...hub.nba.rest, ...hub.nhl.special, ...hub.nhl.rest];
for (const g of hubGames) {
  for (const s of [g.away, g.home]) {
    if (s.name === "TBD") continue;
    count(`Hub ${g.league}`);
    const where = `/weekend ${g.date} ${g.away.name} ${g.joiner} ${g.home.name}`;
    if (s.img) {
      checkPath(`${where} (${s.name})`, s.img);
      // College looks are free text; the tile's color must be the jersey's,
      // not only the helmet's or the pants' ("white Lobos script helmet").
      if (g.league === "CFB" && s.look) {
        const closet = cfbTeamBySchool(s.name)?.closet ?? {};
        const color = Object.keys(closet).find((k) => closet[k] === s.img);
        const l = s.look.toLowerCase();
        const hits = color ? [...l.matchAll(new RegExp(`\\b${color}s?\\b((?:\\s+[a-z']+){0,3})`, "g"))] : [];
        if (hits.length && hits.every((m) => /\b(helmets?|pants|facemasks?|logo|script|numbers|trim|stripes?|socks)\b/.test(m[1])))
          wrong.push(`CFB ${s.name}, ${where}: "${s.look}" -> ${s.img.split("/").pop()} (that color is the helmet or pants)`);
      }
      continue;
    }
    // College: cfbLookTile already tries every color word of the jersey, so a
    // college miss means we have no photo in that color: a warning.
    const fixable = false;
    miss(g.league, s.name, where, s.look, s.logo ? "logo" : s.mono ? `monogram ${s.mono}` : "nothing", fixable);
  }
}

// ---------------------------------- My Teams / Tonight / team page cards ----
const horizon = now.getTime() + 7 * 86400000;
for (const c of getMyTeamCards(now, 6)) {
  if (!["NFL", "NBA", "NHL"].includes(c.league)) continue;
  for (const g of c.upcoming ?? (c.next ? [c.next] : [])) {
    if (g.at > horizon) continue;
    count(`Cards ${c.league}`);
    const where = `team card ${g.when} ${g.opp}`;
    if (g.img) checkPath(`${c.league} ${c.nickname} ${where}`, g.img);
    else miss(c.league, c.nickname, where, g.look, "logo", false);
  }
}

// ----------------------------------------------------------------- report ----
const gaps = misses.filter((m) => m.gap);
const fails = misses.filter((m) => !m.gap && (m.fixable || strict));
const warns = misses.filter((m) => !m.gap && !m.fixable && !strict);
console.log(`Checked: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")} (weekend ${hub.fri} to ${hub.mon})`);
for (const m of fails) console.error(`✗ ${m.league} ${m.team}, ${m.where}: "${m.label}" shows ${m.shows}${m.fixable ? " but a matching photo exists" : ""}`);
for (const w of wrong) console.error(`✗ wrong jersey? ${w}`);
for (const b of broken) console.error(`✗ broken image: ${b}`);
for (const m of warns) console.log(`! no photo: ${m.league} ${m.team}, ${m.where}: "${m.label}" shows ${m.shows}`);
if (showAll) for (const m of gaps) console.log(`· known gap (${m.gap}): ${m.league} ${m.team}, ${m.where}: "${m.label}"`);
else if (gaps.length) console.log(`${gaps.length} known gaps without a photo (--all to list)`);
const bad = fails.length + wrong.length + broken.length;
if (bad) {
  console.error(`\n${bad} jersey image problem(s). Add a verified alias (NAMED_SPECIAL_PHOTOS in lib/nflTrackerTeamIndex.ts) or correct the label; if no correct photo exists, add the jersey to KNOWN_GAPS in this script.`);
  process.exit(1);
}
console.log(`✓ no wrong or missing jersey photo we could have shown${warns.length ? ` (${warns.length} sides have no photo of that jersey)` : ""}`);
