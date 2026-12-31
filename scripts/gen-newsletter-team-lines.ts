// Builds content/data/newsletter-team-lines.json: one plain-text line per team
// saying what that team wears next. scripts/sync-newsletter-team-lines.mjs
// copies each subscriber's line into their beehiiv "Team This Week" field at
// deploy time, and the issue shows it with the merge tag
//   {{Team This Week | <fallback>}}
// Run before every newsletter:  npx tsx scripts/gen-newsletter-team-lines.ts
// then read the file, commit and deploy. (beehiiv Free plan: text only.)
import fs from "fs";
import path from "path";
import { buildNflTeamIndex } from "../lib/nflTrackerTeamIndex";
import { buildWinterIndex } from "../lib/winterTrackerIndex";
import { nflCurrentWeek, nflUniformName } from "../lib/teamWearAnswers";
import kickoffs from "../content/data/nfl-kickoffs-2026.json";

const now = new Date();
const lines: Record<string, string> = {};
const names: Record<string, string> = {};

const etDay = (d: Date, withTime: boolean) =>
  d.toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }) + (withTime ? " ET" : "");

// NFL: this week's game off each club's schedule grid.
const week = Math.min(nflCurrentWeek(now), 18);
const nfl = buildNflTeamIndex();
for (const t of nfl) {
  const g = t.games.find((x) => x.week === week);
  if (!g || g.bye) continue;
  const oppNick = g.opponent.replace(/\s*\(.*\)\s*$/, "");
  const homeNick = g.home ? t.nickname : oppNick;
  const k = (kickoffs as { games: { week: number; home: string; kickoff: string }[] }).games.find(
    (x) => x.week === week && x.home === homeNick,
  );
  const when = k ? etDay(new Date(k.kickoff), true) : (g.date ?? g.window);
  const jersey = nflUniformName(g.uniform).replace(/\s*\((worn|confirmed)\)/gi, "").replace(/^worn:\s*/i, "");
  const status = g.confirmed ? "confirmed by the team" : "expected from the team's schedule";
  const line = `${t.nickname}: ${jersey} ${g.home ? "at home against" : "on the road at"} the ${oppNick}, ${when} (${status}).`;
  for (const key of new Set([t.slug, t.key])) {
    lines[key] = line;
    names[key] = t.name;
  }
}

// NBA and NHL: the next game on the calendar, with the jersey when we have it.
const today = now.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
for (const t of buildWinterIndex()) {
  const g = t.games.find((x) => x.date >= today);
  if (!g) continue;
  const day = etDay(new Date(`${g.date}T17:00:00Z`), false);
  const where = `${g.home ? "at home against" : "on the road at"} ${g.opponent}`;
  const jersey = g.uniform ?? g.expected;
  const line = jersey
    ? `${t.nickname}: ${jersey} ${where}, ${day}${g.uniform && g.confirmed !== false ? "" : " (expected)"}.`
    : `${t.nickname}: next game is ${where}, ${day}.`;
  for (const key of new Set([t.slug, t.key])) {
    if (lines[key]) continue; // an NFL club already owns this key
    lines[key] = line;
    names[key] = t.name;
  }
}

const out = { generated: now.toISOString(), nflWeek: week, lines, names };
fs.writeFileSync(
  path.join(process.cwd(), "content/data/newsletter-team-lines.json"),
  JSON.stringify(out, null, 2) + "\n",
);
console.log(`${Object.keys(lines).length} keys written`);
