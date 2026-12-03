#!/usr/bin/env node
// Fill the bowl and playoff team slots in content/data/bowl-games-2026-27.json
// from ESPN's postseason scoreboard feed. Run it Sunday night after selection
// day (and again whenever more pairings come out):
//
//   node scripts/set-bowl-teams.mjs            # dry run: prints what it would change
//   node scripts/set-bowl-teams.mjs --write    # saves the data file
//
// What it does, per ESPN event:
//   - matches the event to a game in the data file by bowl name (CFP first-round
//     games by kickoff order), and checks the date agrees
//   - fills away/home { id, name } for every real team (ESPN lists "TBD" until set);
//     home = ESPN's home team = the bowl's designated home team / higher seed
//   - adds a CFP seed when ESPN gives one
//   - fills a missing kickoff time or TV network
// It never touches look / status / note (those are ours), and keeps them when
// the team in a slot is unchanged. If a slot's team CHANGES, the old look is
// dropped and the change is printed. Events it cannot match are listed so a
// new bowl can be added by hand.
//
// After --write: npx tsc --noEmit, check /bowl-games locally, then commit. Game
// pages with both teams set become indexable and join the sitemap on deploy.

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FILE = path.join(ROOT, "content/data/bowl-games-2026-27.json");
const WRITE = process.argv.includes("--write");
const seasonArg = process.argv.find((a) => a.startsWith("--season="));
const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const SEASON = seasonArg ? seasonArg.split("=")[1] : data.season.slice(0, 4);

// Team slugs the site already knows (logo map), so ids line up with logos,
// jersey tiles and schedule posts.
const logoSrc = fs.readFileSync(path.join(ROOT, "lib/teamLogos.ts"), "utf8");
const bySlugBlock = logoSrc.slice(logoSrc.indexOf("TEAM_LOGO_BY_SLUG"));
const KNOWN = new Set([...bySlugBlock.matchAll(/^\s*"([a-z0-9-]+)": "\/logos\/teams\/ncaa-/gm)].map((m) => m[1]));
const siteSlug = (name) => name.toLowerCase().replace(/[.&']/g, "").replace(/\s+/g, "-");
const cleanSlug = (name) => name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
const teamId = (displayName) => (KNOWN.has(siteSlug(displayName)) ? siteSlug(displayName) : cleanSlug(displayName));

const norm = (s) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
const etDate = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
const isTbdTime = (iso) => /T05:00(:00)?Z$/.test(iso); // ESPN's midnight-ET placeholder
const toEtIso = (iso) => {
  const d = new Date(iso);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, timeZoneName: "shortOffset" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  const off = (p.timeZoneName.match(/GMT([+-]\d+)/) || [, "-5"])[1];
  const hh = p.hour === "24" ? "00" : p.hour;
  return `${p.year}-${p.month}-${p.day}T${hh}:${p.minute}:00${off.startsWith("-") ? "-" : "+"}${String(Math.abs(Number(off))).padStart(2, "0")}:00`;
};

const url = `https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?dates=${SEASON}&seasontype=3&week=1&limit=300`;
const res = await fetch(url, { headers: { "user-agent": "colorway-data-script" } });
if (!res.ok) {
  console.error(`ESPN feed returned ${res.status}`);
  process.exit(1);
}
const feed = await res.json();
const events = (feed.events ?? []).map((e) => {
  const c = e.competitions?.[0] ?? {};
  return {
    headline: c.notes?.[0]?.headline || e.name || "",
    date: e.date,
    venue: c.venue?.fullName,
    tv: (c.broadcasts ?? []).flatMap((b) => b.names ?? []),
    sides: Object.fromEntries(
      (c.competitors ?? []).map((x) => [
        x.homeAway,
        {
          tbd: !x.team || x.team.displayName === "TBD" || Number(x.team.id) <= 0,
          id: x.team ? teamId(x.team.displayName) : "",
          name: x.team?.location ?? x.team?.shortDisplayName ?? "",
          seed: x.seed ? Number(x.seed) : undefined,
        },
      ]),
    ),
  };
});
console.log(`ESPN: ${events.length} postseason events for ${SEASON}.`);

const games = data.games;
const changes = [];
const matched = new Set();

function applySide(game, slot, s) {
  if (!s || s.tbd) return;
  const cur = game[slot];
  if (cur && cur.id === s.id) {
    if (s.seed && cur.seed !== s.seed) {
      changes.push(`${game.name}: ${slot} seed ${cur.seed ?? "-"} -> ${s.seed}`);
      cur.seed = s.seed;
    }
    return;
  }
  if (cur && cur.id !== s.id) changes.push(`${game.name}: ${slot} CHANGED ${cur.id} -> ${s.id} (look/status cleared)`);
  else changes.push(`${game.name}: ${slot} = ${s.name} (${s.id})`);
  game[slot] = { id: s.id, name: s.name, ...(s.seed ? { seed: s.seed } : {}) };
}

function fill(game, ev) {
  matched.add(game.slug);
  if (game.date && game.date !== etDate(ev.date) && !isTbdTime(ev.date)) {
    console.warn(`  ! ${game.name}: our date ${game.date}, ESPN ${etDate(ev.date)}. Check it.`);
  }
  if (!game.kickoff && !isTbdTime(ev.date)) {
    game.kickoff = toEtIso(ev.date);
    delete game.timeNote;
    changes.push(`${game.name}: kickoff ${game.kickoff}`);
  }
  if (!game.tv && ev.tv.length) {
    game.tv = ev.tv.join("/");
    changes.push(`${game.name}: TV ${game.tv}`);
  }
  applySide(game, "away", ev.sides.away);
  applySide(game, "home", ev.sides.home);
}

// CFP first round: four untitled games, matched in kickoff order.
const firstRoundEvents = events.filter((e) => /first round/i.test(e.headline)).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
const firstRoundGames = games.filter((g) => g.round === "cfp-first-round").sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
firstRoundEvents.forEach((ev, i) => firstRoundGames[i] && fill(firstRoundGames[i], ev));

const unmatched = [];
for (const ev of events.filter((e) => !/first round/i.test(e.headline))) {
  const h = norm(ev.headline);
  const game = games
    .filter((g) => g.round !== "cfp-first-round")
    .map((g) => ({ g, key: norm(g.name.replace(/^CFP /, "")) }))
    .filter(({ key }) => h.includes(key))
    .sort((a, b) => b.key.length - a.key.length)[0]?.g;
  if (game) fill(game, ev);
  else unmatched.push(`${etDate(ev.date)} ${ev.headline} (${ev.venue ?? "no venue"})`);
}

const missing = games.filter((g) => !matched.has(g.slug)).map((g) => g.name);
console.log(changes.length ? `\n${changes.length} change(s):\n  ${changes.join("\n  ")}` : "\nNo changes.");
if (unmatched.length) console.log(`\nESPN events with no game in our file (add by hand if real):\n  ${unmatched.join("\n  ")}`);
if (missing.length) console.log(`\nOur games ESPN did not list:\n  ${missing.join("\n  ")}`);
const set = games.filter((g) => g.away && g.home).length;
console.log(`\n${set} of ${games.length} games have both teams.`);

if (WRITE && changes.length) {
  data.checked = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(FILE, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Saved ${path.relative(ROOT, FILE)}.`);
} else if (changes.length) {
  console.log("Dry run. Re-run with --write to save.");
}
