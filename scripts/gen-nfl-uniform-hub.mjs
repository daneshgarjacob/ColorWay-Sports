#!/usr/bin/env node
// Writes the data blocks of the NFL league hub, content/posts/nfl-uniform-schedule-2026.md,
// the page we want ranking for "nfl uniform schedule", "uniforms for nfl" and
// "nfl uniforms this week". Nothing in these blocks is typed by hand: every
// uniform comes from the week-by-week grid inside each team's own
// "<team>-uniform-schedule-2026" post (the same grid lib/nflTrackerTeamIndex.ts
// reads), kickoff times from content/data/nfl-kickoffs-2026.json and finals from
// content/data/nfl-scores-2026.json.
//
// Blocks it owns (rewritten in place on every run, so it is safe to run any time):
//   <!-- nfl-hub-answer:start/end -->  the direct answer at the top of the page
//   <!-- nfl-hub-week:start/end -->    "This Week": the games left in the current
//                                      week and every game of the next week, with
//                                      what both teams wear
//   <!-- nfl-hub-teams:start/end -->   all 32 teams: schedule link, the look they
//                                      wear most at home, alternate games this
//                                      season, next game and its uniform
//   <!-- nfl-hub-alts:start/end -->    every alternate, throwback and Rivalries
//                                      game left this season, by date
//   <!-- nfl-hub-faq:start/end -->     the FAQ answers that carry numbers
// plus the frontmatter excerpt and updatedDate.
//
// Keep it current: it runs in `prebuild`, so every deploy rebuilds the blocks
// from the team grids. Run it by hand after editing a team grid:
//   node scripts/gen-nfl-uniform-hub.mjs [--now 2026-12-08T12:00:00Z] [--dry]
//
// "Confirmed" = the team's grid star (the club posted or announced that look).
// Anything else is reported as what the team's schedule page lists, never as a
// guess of ours.

import fs from "node:fs";

const HUB = "content/posts/nfl-uniform-schedule-2026.md";
const dry = process.argv.includes("--dry");
const nowArg = process.argv.slice(2).find((a, i, xs) => xs[i - 1] === "--now");
const NOW = nowArg ? new Date(nowArg) : new Date();

// slug -> [full name, nickname as written in the grids and the kickoff file]
const TEAMS = {
  "49ers": ["San Francisco 49ers", "49ers"],
  "arizona-cardinals": ["Arizona Cardinals", "Cardinals"],
  bears: ["Chicago Bears", "Bears"],
  bengals: ["Cincinnati Bengals", "Bengals"],
  bills: ["Buffalo Bills", "Bills"],
  broncos: ["Denver Broncos", "Broncos"],
  browns: ["Cleveland Browns", "Browns"],
  buccaneers: ["Tampa Bay Buccaneers", "Buccaneers"],
  chargers: ["Los Angeles Chargers", "Chargers"],
  chiefs: ["Kansas City Chiefs", "Chiefs"],
  colts: ["Indianapolis Colts", "Colts"],
  commanders: ["Washington Commanders", "Commanders"],
  cowboys: ["Dallas Cowboys", "Cowboys"],
  dolphins: ["Miami Dolphins", "Dolphins"],
  eagles: ["Philadelphia Eagles", "Eagles"],
  falcons: ["Atlanta Falcons", "Falcons"],
  jaguars: ["Jacksonville Jaguars", "Jaguars"],
  jets: ["New York Jets", "Jets"],
  lions: ["Detroit Lions", "Lions"],
  "new-york-giants": ["New York Giants", "Giants"],
  packers: ["Green Bay Packers", "Packers"],
  panthers: ["Carolina Panthers", "Panthers"],
  patriots: ["New England Patriots", "Patriots"],
  raiders: ["Las Vegas Raiders", "Raiders"],
  rams: ["Los Angeles Rams", "Rams"],
  ravens: ["Baltimore Ravens", "Ravens"],
  saints: ["New Orleans Saints", "Saints"],
  seahawks: ["Seattle Seahawks", "Seahawks"],
  steelers: ["Pittsburgh Steelers", "Steelers"],
  texans: ["Houston Texans", "Texans"],
  titans: ["Tennessee Titans", "Titans"],
  vikings: ["Minnesota Vikings", "Vikings"],
};

// Which jersey labels are an alternate, throwback, Rivalries or other special
// set, per club. Tested against the JERSEY part of the grid label only (the
// first segment, so "White · Orange Pants" is never read as the orange jersey).
// Each pattern matches the specials that club's own schedule post names.
const ALT = {
  "49ers": /1994|rivalries/i,
  "arizona-cardinals": /rivalries|black/i,
  bears: /1936|rivalries/i,
  bengals: /orange|white bengal/i,
  bills: /nickel city|cold front|red/i,
  broncos: /midnight navy|throwback/i,
  browns: /alpha dawg/i,
  buccaneers: /1976|pewter/i,
  chargers: /super chargers|charger power/i,
  chiefs: null,
  colts: /anvil|white out|indiana nights/i,
  commanders: /hail raiser/i,
  cowboys: /arctic|thanksgiving classic/i,
  dolphins: /throwback|dark water/i,
  eagles: /kelly|black/i,
  falcons: /1966/i,
  jaguars: /throwback|rivalries|^black$/i,
  jets: /white out|classic|black|rivalries/i,
  lions: /black|rivalries/i,
  "new-york-giants": /legacy|vintage/i,
  packers: /rivalries|1923/i,
  panthers: /panther blue/i,
  patriots: /pat patriot|nor.?easter/i,
  raiders: /classic/i,
  rams: /classic sol|fearsome|midnight/i,
  ravens: /white noise|purple rising|darkness/i,
  saints: /^gold|white alt/i,
  seahawks: /throwback|rivalries/i,
  steelers: /color rush|1933/i,
  texans: /battle red|rivalries|blue alternate/i,
  titans: /music city/i,
  vikings: /classic|rivalries|winter warrior/i,
};

const NICK2SLUG = Object.fromEntries(Object.entries(TEAMS).map(([s, [, n]]) => [n, s]));
const FULL2SLUG = Object.fromEntries(Object.entries(TEAMS).map(([s, [f]]) => [f, s]));
const page = (slug) => `/stories/${slug}-uniform-schedule-2026`;
const nick = (slug) => TEAMS[slug][1];
const link = (slug) => `[${nick(slug)}](${page(slug)})`;

// ---------- the grids ----------
const CELL = new RegExp(
  '<div style="([^"]*)">\\s*<div style="[^"]*">WEEK\\s*(\\d+)</div>' +
    '\\s*<div style="[^"]*">(.*?)</div>' +
    '\\s*<div style="[^"]*">(.*?)</div>',
  "gs",
);
const strip = (s) =>
  s.replace(/<[^>]+>/g, "").replace(/&middot;/g, "·").replace(/&#9733;|&starf;|&#x2605;/gi, "★")
    .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").trim();
// Game notes that share the label with the jersey: windows, venues, results, the
// other team's jersey.
const NOTE = /^(TNF|SNF|MNF|Wed(nesday)?|Thu(rsday)?|Sat(urday)?|Christmas|Thanksgiving|Black Friday|Netflix|London|Dublin|Paris|Madrid|Munich|Berlin|Melbourne|Rio|São Paulo|Sao Paulo|Mexico City|Toronto|Road|[WL] \d+-\d+|.* in White|.* Socks)$/i;

function cleanLabel(raw) {
  const confirmed = /★|\((Confirmed|Announced|Worn)\)|^Worn:/i.test(raw);
  const t = raw.replace(/★/g, "").replace(/\((Confirmed|Announced|Worn)\)/gi, "").replace(/^Worn:\s*/i, "");
  const parts = t.split(/\s*·\s*/).map((p) => p.trim()).filter(Boolean).filter((p) => !NOTE.test(p));
  return { label: parts.join(" · "), jersey: parts[0] ?? "", confirmed };
}

const grids = {};
for (const slug of Object.keys(TEAMS)) {
  const md = fs.readFileSync(`content/posts/${slug}-uniform-schedule-2026.md`, "utf8");
  const games = [];
  for (const m of md.matchAll(CELL)) {
    const matchup = strip(m[3]);
    if (/^bye$/i.test(matchup)) { games.push({ week: Number(m[2]), bye: true }); continue; }
    const home = /^vs/i.test(matchup);
    const oppNick = matchup.replace(/^(vs\.?|at)\s+/i, "").replace(/\s*\(.*\)\s*$/, "").trim();
    const { label, jersey, confirmed } = cleanLabel(strip(m[4]));
    const alt = ALT[slug] ? ALT[slug].test(jersey) : false;
    games.push({ week: Number(m[2]), bye: false, home, opp: NICK2SLUG[oppNick], oppNick, label, jersey, confirmed, alt });
  }
  if (games.length !== 18) console.error(`! ${slug}: ${games.length} grid cells (expected 18)`);
  grids[slug] = games.sort((a, b) => a.week - b.week);
}

// ---------- schedule + finals ----------
const KICK = JSON.parse(fs.readFileSync("content/data/nfl-kickoffs-2026.json", "utf8")).games;
const SCORES = JSON.parse(fs.readFileSync("content/data/nfl-scores-2026.json", "utf8")).weeks;
const finalOf = (week, homeSlug) =>
  (SCORES[String(week)] ?? []).find((g) => FULL2SLUG[g.home] === homeSlug && g.final);

const games = KICK.map((k) => {
  const home = NICK2SLUG[k.home], away = NICK2SLUG[k.away];
  const kick = Date.parse(k.kickoff);
  const fin = finalOf(k.week, home);
  return {
    week: k.week, home, away, kick, timeSet: k.timeSet, venue: k.venue, neutral: k.neutral,
    final: Boolean(fin) || kick + 4.5 * 3600_000 < NOW.getTime(),
    score: fin ? { home: fin.homeScore, away: fin.awayScore } : null,
    h: grids[home]?.find((g) => g.week === k.week && !g.bye),
    a: grids[away]?.find((g) => g.week === k.week && !g.bye),
  };
}).filter((g) => g.home && g.away).sort((x, y) => x.kick - y.kick);

const ET = "America/New_York";
const etDate = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: ET });
const longDay = (ms) => new Date(ms).toLocaleDateString("en-US", { timeZone: ET, weekday: "long", month: "long", day: "numeric" });
const shortDay = (ms) => {
  const d = new Date(ms);
  const wd = d.toLocaleDateString("en-US", { timeZone: ET, weekday: "short" });
  const md = d.toLocaleDateString("en-US", { timeZone: ET, month: "numeric", day: "numeric" });
  return `${wd} ${md}`;
};
const clock = (ms) => {
  const t = new Date(ms).toLocaleTimeString("en-US", { timeZone: ET, hour: "numeric", minute: "2-digit" });
  return t.replace(" AM", " a.m.").replace(" PM", " p.m.");
};
const monthDay = (ms) => new Date(ms).toLocaleDateString("en-US", { timeZone: ET, month: "long", day: "numeric" });
const todayEt = etDate(NOW.getTime());
const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const num = (n) => (n <= 10 ? NUM[n] : String(n));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// "White" -> "white", "Pat Patriot" -> "the Pat Patriot", for use after "in"
const PLAIN = /^(all[- ])?(white|black|navy|red|blue|green|teal|orange|purple|gold|brown|aqua|scarlet|burgundy|royal|silver|pewter|powder blue|midnight green|honolulu blue|cardinal red|college navy|sunset orange|summit white|titans blue|deep steel blue|blue primary)$/i;
function jp(j) {
  if (PLAIN.test(j)) return j.toLowerCase();
  let t = j.replace(/\bAlt\b/, "Alternate");
  if (/(Throwback|Alternate|Rivalries|Helmet)$/.test(t)) t = t.replace(/^(White|Black|Red|Blue|Royal|Orange)\b/, (w) => w.toLowerCase());
  t = t.replace(/\b(Throwback|Alternate|Helmet)\b/g, (w) => w.toLowerCase());
  return `the ${t}${/Rivalries$/.test(t) ? " uniform" : ""}`;
}
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

// readable look: "Summit White · Orange Pants" -> "Summit White, orange pants"
const look = (g) => {
  if (!g) return "Not on the team's schedule page";
  const [first, ...rest] = g.label.split(" · ");
  const body = [first, ...rest.map((r) => (/pants|helmet/i.test(r) ? r.toLowerCase() : r))].join(", ");
  return `${body} (${g.confirmed ? "confirmed" : "schedule"})`;
};

// ---------- which week is "this week" ----------
const upcoming = games.filter((g) => !g.final);
const curWeek = upcoming[0]?.week ?? 18;
const curGames = games.filter((g) => g.week === curWeek);
const curLeft = curGames.filter((g) => !g.final);
const weekUnderway = curLeft.length < curGames.length;
const nextWeek = weekUnderway && curWeek < 18 ? curWeek + 1 : null;
const nextGames = nextWeek ? games.filter((g) => g.week === nextWeek) : [];
const byesOf = (week) => Object.keys(TEAMS).filter((s) => grids[s].find((g) => g.week === week)?.bye).map(nick);
const windowOf = (gs) => gs.length ? (etDate(gs[0].kick) === etDate(gs.at(-1).kick) ? longDay(gs[0].kick) : `${longDay(gs[0].kick)} to ${longDay(gs.at(-1).kick)}`) : "";

function weekTable(gs) {
  const rows = gs.map((g) => {
    const when = `${shortDay(g.kick)}${g.timeSet ? `, ${clock(g.kick)}` : ""}`;
    const game = `${link(g.away)} at ${link(g.home)}${g.neutral ? ` (${g.venue})` : ""}${g.score ? ` (Final: ${nick(g.away)} ${g.score.away}, ${nick(g.home)} ${g.score.home})` : ""}`;
    return `| ${when} | ${game} | ${look(g.a)} | ${look(g.h)} |`;
  });
  return `| Day, Time (ET) | Game | Road Team Wears | Home Team Wears |\n|---|---|---|---|\n${rows.join("\n")}`;
}
const altLine = (g, side) => {
  const me = side === "h" ? g.home : g.away, them = side === "h" ? g.away : g.home;
  const x = g[side];
  return `the ${link(me)} in ${jp(x.jersey)} ${side === "h" ? "against" : "at"} the ${nick(them)}`;
};
const altsIn = (gs) => gs.flatMap((g) => [g.a?.alt ? altLine(g, "a") : null, g.h?.alt ? altLine(g, "h") : null]).filter(Boolean);

let week = "";
if (weekUnderway && curLeft.length) {
  const tonight = curLeft.filter((g) => etDate(g.kick) === todayEt);
  const head = tonight.length === curLeft.length
    ? `### Tonight: Week ${curWeek} Ends With ${curLeft.map((g) => `${nick(g.away)} At ${nick(g.home)}`).join(" And ")}`
    : `### Still To Play In Week ${curWeek}`;
  week += `${head}\n\n${weekTable(curLeft)}\n\n`;
  const played = curGames.length - curLeft.length;
  week += `${played === 1 ? `The other Week ${curWeek} game is final, with what both teams wore,` : `The other ${num(played)} Week ${curWeek} games are final, with what both teams wore in each one,`} in the [NFL Week ${curWeek} uniforms guide](/stories/nfl-week-${curWeek}-uniforms-2026) and the [NFL uniform tracker](/stories/nfl-uniform-tracker-2026).\n\n`;
}
const showWeek = nextWeek ?? curWeek;
const showGames = nextWeek ? nextGames : curGames;
if (showGames.length) {
  const byes = byesOf(showWeek);
  const alts = altsIn(showGames.filter((g) => !g.final));
  week += `### Week ${showWeek}: What Every NFL Team Is Wearing (${windowOf(showGames)})\n\n`;
  week += `${cap(num(showGames.length))} games${byes.length ? `, with the ${list(byes)} on bye` : ""}. **Confirmed** means the team has posted or announced that look for the game; **schedule** means it is the jersey on the team's own 2026 uniform schedule page, which we update the moment the team posts.\n\n`;
  week += `${weekTable(showGames)}\n\n`;
  week += alts.length
    ? `**The Week ${showWeek} alternates:** ${list(alts)}.`
    : `**No alternates in Week ${showWeek}:** every team is in its regular home or road set.`;
}

// ---------- the 32-team table ----------
// One name per jersey for the "worn most at home" count. "Purple / White" is
// the purple jersey with white pants; the aliases fold two names for one jersey.
const ALIAS = {
  lions: { Blue: "Honolulu Blue" },
  "arizona-cardinals": { Red: "Cardinal Red" },
  colts: { Royal: "Blue" },
  "new-york-giants": { Royal: "Blue" },
  titans: { Blue: "Titans Blue" },
  seahawks: { "College Navy": "Navy" },
};
const norm = (slug, j) => {
  const k = j.replace(/^All[- ]/i, "").replace(/ Primary$/i, "").replace(/\s*\/.*$/, "").trim();
  return ALIAS[slug]?.[k] ?? k;
};
const nextOf = (slug) => upcoming.find((g) => g.home === slug || g.away === slug);
let altTotal = 0, altLeft = 0;
const whiteAtHome = [];
const teamRows = Object.keys(TEAMS).sort((a, b) => TEAMS[a][0].localeCompare(TEAMS[b][0])).map((slug) => {
  const gs = grids[slug].filter((g) => !g.bye);
  const tally = {};
  for (const g of gs.filter((x) => x.home && !x.alt)) { const k = norm(slug, g.jersey); tally[k] = (tally[k] || 0) + 1; }
  const homeLook = Object.entries(tally).sort((x, y) => y[1] - x[1])[0];
  if (homeLook && /white$/i.test(homeLook[0])) whiteAtHome.push(`${nick(slug)} (${homeLook[1]} of ${gs.filter((g) => g.home).length} home games)`);
  const alts = gs.filter((g) => g.alt);
  const left = alts.filter((g) => upcoming.some((u) => u.week === g.week && (u.home === slug || u.away === slug)));
  altTotal += alts.length; altLeft += left.length;
  const nx = nextOf(slug);
  let next = "Season complete";
  if (nx) {
    const mine = nx.home === slug ? nx.h : nx.a;
    next = `Wk ${nx.week}, ${shortDay(nx.kick)} ${nx.home === slug ? "vs" : "at"} ${nick(nx.home === slug ? nx.away : nx.home)}: ${look(mine)}`;
  }
  const altTxt = alts.length ? `${alts.length}${left.length ? ` (${left.length} left)` : " (all played)"}` : "0";
  return `| [${TEAMS[slug][0]}](${page(slug)}) | ${homeLook ? `${homeLook[0]} (${homeLook[1]} of ${gs.filter((g) => g.home).length})` : "-"} | ${altTxt} | ${next} |`;
});
const teams = `| Team (Uniform Schedule) | Worn Most At Home | Alternate Games | Next Game: Uniform |\n|---|---|---|---|\n${teamRows.join("\n")}`;

// ---------- every alternate game left ----------
const altGames = upcoming.flatMap((g) => [g.a?.alt ? { g, side: "a" } : null, g.h?.alt ? { g, side: "h" } : null]).filter(Boolean);
const byDay = new Map();
for (const x of altGames) {
  const k = etDate(x.g.kick);
  if (!byDay.has(k)) byDay.set(k, { ms: x.g.kick, week: x.g.week, items: [] });
  byDay.get(k).items.push(`${altLine(x.g, x.side)}${x.g[x.side].confirmed ? "" : " (schedule)"}`);
}
const alts = [...byDay.values()].map((d) => `- **${longDay(d.ms)} (Week ${d.week}):** ${cap(list(d.items))}.`).join("\n")
  || "- None left on the 2026 regular-season calendar.";

// ---------- direct answer ----------
const curNote = weekUnderway && curLeft.length
  ? `Week ${curWeek} ${curLeft.every((g) => etDate(g.kick) === todayEt) ? "finishes tonight" : "is still being played"} with ${list(curLeft.map((g) => `${nick(g.away)} at ${nick(g.home)}: the ${nick(g.away)} in ${g.a ? jp(g.a.jersey) : "white"} and the ${nick(g.home)} in ${g.h ? jp(g.h.jersey) : "their home set"}`))}. `
  : "";
const nxAlts = altsIn(showGames.filter((g) => !g.final));
const answer = `**The 2026 NFL uniform schedule, in short:** the home team picks its jersey and the visitor wears the contrasting one, usually white, and on top of that the 32 clubs have **${altTotal} alternate, throwback and Rivalries games** on the 2026 calendar, **${altLeft} of them still to come**. ${curNote}Week ${showWeek} has ${num(showGames.length)} games${showGames.length ? ` starting ${longDay(showGames[0].kick)} with ${nick(showGames[0].away)} at ${nick(showGames[0].home)}` : ""}, and ${nxAlts.length ? `${num(nxAlts.length)} ${nxAlts.length === 1 ? "team wears an alternate" : "teams wear an alternate"}` : "nobody wears an alternate"}. Every team's uniform for every game is below, from each club's own uniform schedule page, updated ${longDay(NOW.getTime())}.`;

// ---------- FAQ answers with numbers ----------
const confirmedNext = showGames.flatMap((g) => [g.a, g.h]).filter((x) => x?.confirmed).length;
const totalNext = showGames.length * 2;
const mostAlts = Object.keys(TEAMS).map((s) => [s, grids[s].filter((g) => !g.bye && g.alt).length]).sort((a, b) => b[1] - a[1]);
const topN = mostAlts[0][1];
const leaders = mostAlts.filter(([, n]) => n === topN).map(([s]) => nick(s));
const zero = mostAlts.filter(([, n]) => n === 0).map(([s]) => nick(s));
const christmas = games.filter((g) => etDate(g.kick) === "2026-12-25");
const xmas = christmas.length
  ? christmas.map((g) => `${nick(g.away)} at ${nick(g.home)}, with the ${nick(g.away)} in ${g.a ? jp(g.a.jersey) : "white"} and the ${nick(g.home)} in ${g.h ? jp(g.h.jersey) : "the home set"}`)
  : [];
const faq = [
  [`What uniforms are NFL teams wearing this week?`, `Week ${showWeek} runs ${windowOf(showGames)}: ${num(showGames.length)} games, and ${confirmedNext} of the ${totalNext} uniforms are confirmed by the teams so far. ${nxAlts.length ? `The alternates: ${list(nxAlts.map((s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")))}.` : "No team is in an alternate."} The full matchup table is at the top of this page.`],
  [`How many alternate uniform games are left in the 2026 NFL season?`, `${altLeft} of the ${altTotal} alternate, throwback and Rivalries games on the 2026 calendar are still to be played, every one listed by date on this page.`],
  [`Which NFL team wears the most alternate uniforms in 2026?`, `The ${list(leaders)}, with ${topN} alternate, throwback or Rivalries games${leaders.length > 1 ? " each" : ""}.${zero.length ? ` The ${list(zero)} have none: the regular home and road set every week.` : ""}`],
  ...(whiteAtHome.length ? [[`Which NFL teams wear white at home in 2026?`, `${cap(list(whiteAtHome.map((t) => `the ${t}`)))} wear white in more home games than any other look, which puts their visitors in color. Everyone else wears its color at home most weeks.`]] : []),
  ...(xmas.length ? [[`What uniforms are NFL teams wearing on Christmas Day 2026?`, `${cap(xmas.join("; "))}. Every detail is in [NFL Christmas Day uniforms 2026](/stories/nfl-christmas-day-uniforms-2026).`]] : []),
].map(([q, a]) => `**${q}**\n${a}`).join("\n\n");

// ---------- write ----------
let s = fs.readFileSync(HUB, "utf8");
const before = s;
const put = (name, body) => {
  const re = new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`);
  if (!re.test(s)) { console.error(`✗ hub: <!-- ${name}:start/end --> markers not found`); process.exitCode = 1; return; }
  s = s.replace(re, () => `<!-- ${name}:start -->\n${body}\n<!-- ${name}:end -->`);
};
put("nfl-hub-answer", answer);
put("nfl-hub-week", week);
put("nfl-hub-teams", teams);
put("nfl-hub-alts", alts);
put("nfl-hub-faq", `${faq}\n`); // blank line so the last answer never runs into the end marker
s = s.replace(/^excerpt: .*$/m, () => `excerpt: ${JSON.stringify(`The 2026 NFL uniform schedule, updated ${monthDay(NOW.getTime())}: uniforms for all 32 NFL teams, what every team wears in Week ${showWeek}, each club's next game and every alternate, throwback and Rivalries date left.`)}`);
if (s !== before) {
  s = s.replace(/^updatedDate:\s*['"]?\d{4}-\d{2}-\d{2}['"]?\s*$/m, `updatedDate: "${todayEt}"`);
  if (dry) console.log(s.slice(0, 6000));
  else fs.writeFileSync(HUB, s);
  console.log(`✓ NFL hub (week ${curWeek}${nextWeek ? ` + ${nextWeek}` : ""}, ${altLeft}/${altTotal} alternates left)`);
} else console.log("· NFL hub: unchanged");
