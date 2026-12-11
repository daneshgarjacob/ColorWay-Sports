#!/usr/bin/env node
// Writes the in-season top of the 30 NBA team uniform schedule posts, computed
// from the data files, nothing typed by hand:
//   scripts/data/nba-schedule-2026-27.txt            (every dated game)
//   scripts/data/nba-announced-uniforms-2026-27.json (the scheduled jersey per game)
//   scripts/data/nba-worn-2026-27.json               (finals + what was actually worn)
//   scripts/data/nba-cup-2026-27.json                (NBA Cup knockout state)
//
// Blocks it owns (rewritten in place on every run, so it is safe to run daily):
//   - nba-now        the opening paragraph: what the team wore last game and
//                    what it wears next (jersey by color first, then edition)
//   - intro          season so far: jerseys worn vs scheduled, next special night
//   - grid           the season count grid (scheduled, with how many worn so far)
//                    and the NBA Cup note for the last December dates
//   - faq, bottom    schedule FAQs and the Bottom Line
//   - the "wearing tonight" and "what they wore last game" FAQ answers, excerpt
//
// Also writes the top of the NBA hub (nba-uniform-schedule-2026-27.md).
//
// The hand-written Pacers, Nets and Bucks posts only get the nba-now block
// (inserted above their own opening); the rest of those pages is hand-kept.
//
// Jersey colors come from each post's own closet cards (img alt text
// "... Icon Edition jersey for 2026-27: kelly green"), falling back to
// lib/nbaTileColors.ts.
//
//   node scripts/gen-nba-uniform-counts.mjs [--date YYYY-MM-DD] [--hub-only]
//
// The hub blocks: nba-hub-now (direct answer, tonight's games with both
// jerseys, special jerseys this week, NBA Cup), nba-hub-teams (all 30 clubs:
// most-scheduled home jersey, City/Classic/Specter nights, next game and
// jersey) and nba-hub-faq (the FAQ answers that carry dates and numbers).
//
// --date sets "today" (default: today's date in US Eastern). Run it in the
// nightly pass right after gen-nba-schedule-tables.mjs (see nba-worn-log.mjs).

import fs from "node:fs";

const SKIP = new Set(["pacers", "nets", "bucks"]); // hand-written: nba-now block only
const TEAMS = {
  "76ers": "PHI", "bucks": "MIL", "bulls": "CHI", "cavaliers": "CLE", "celtics": "BOS",
  "clippers": "LAC", "grizzlies": "MEM", "hawks": "ATL", "hornets": "CHA", "knicks": "NYK",
  "lakers": "LAL", "mavericks": "DAL", "miami-heat": "MIA", "nets": "BKN", "nuggets": "DEN",
  "oklahoma-city-thunder": "OKC", "orlando-magic": "ORL", "pacers": "IND", "pelicans": "NOP",
  "pistons": "DET", "raptors": "TOR", "rockets": "HOU", "sacramento-kings": "SAC",
  "spurs": "SAS", "suns": "PHX", "timberwolves": "MIN", "trail-blazers": "POR",
  "utah-jazz": "UTA", "warriors": "GSW", "wizards": "WAS",
};
const SLUG = Object.fromEntries(Object.entries(TEAMS).map(([s, t]) => [t, s]));
const NAME = {
  ATL: "Hawks", BOS: "Celtics", BKN: "Nets", CHA: "Hornets", CHI: "Bulls", CLE: "Cavaliers",
  DAL: "Mavericks", DEN: "Nuggets", DET: "Pistons", GSW: "Warriors", HOU: "Rockets",
  IND: "Pacers", LAC: "Clippers", LAL: "Lakers", MEM: "Grizzlies", MIA: "Heat", MIL: "Bucks",
  MIN: "Timberwolves", NOP: "Pelicans", NYK: "Knicks", OKC: "Thunder", ORL: "Magic",
  PHI: "76ers", PHX: "Suns", POR: "Trail Blazers", SAC: "Kings", SAS: "Spurs",
  TOR: "Raptors", UTA: "Jazz", WAS: "Wizards",
};
const MONTH = ["", "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = ["Association White", "Icon Edition", "Statement Edition", "City Edition", "Classic Edition", "Specter Edition", "Vice City Edition"];
const BASIC = new Set(["Association White", "Icon Edition", "Statement Edition"]);
const LABEL = { "Association White": "Association Edition" };
const lab = (c) => LABEL[c] || c;
const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const num = (n) => (n <= 10 ? NUM[n] : String(n));
const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${num(n)} times`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const poss = (n) => (n.endsWith("s") ? `${n}'` : `${n}'s`);
const list = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const fmt = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${MONTH[m]} ${d}`; };
const dayFmt = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${MONTH[m]} ${d}`;
};

const argDate = process.argv.slice(2).find((a, i, xs) => xs[i - 1] === "--date");
const today = argDate || new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

const games = fs.readFileSync("scripts/data/nba-schedule-2026-27.txt", "utf8")
  .trim().split("\n").map((l) => { const [d, a, h] = l.split("|"); return { d, a, h }; });
const ANN = JSON.parse(fs.readFileSync("scripts/data/nba-announced-uniforms-2026-27.json", "utf8"));
const WORN = JSON.parse(fs.readFileSync("scripts/data/nba-worn-2026-27.json", "utf8")).games;
const CUP = JSON.parse(fs.readFileSync("scripts/data/nba-cup-2026-27.json", "utf8"));
const SEMIS = typeof CUP.semifinals === "object" ? CUP.semifinals : {};
const QF_LOSER = new Set(CUP.quarterfinalLoserGames || []);
const CUP_ADDED = new Set([...Object.keys(CUP.quarterfinals), ...Object.keys(SEMIS)].map((k) => k.split("|")[0]).concat(CUP.nonKnockoutGames));
const isQF = (g) => `${g.d}|${g.a}|${g.h}` in CUP.quarterfinals;
const isSF = (g) => `${g.d}|${g.a}|${g.h}` in SEMIS;
const semisText = typeof CUP.semifinals === "string" ? CUP.semifinals : "Tuesday, December 8, at the higher seed's arena";

// --- jersey color descriptions, from every NBA post's closet cards
const TILE = Object.fromEntries([...fs.readFileSync("lib/nbaTileColors.ts", "utf8")
  .matchAll(/"([a-z0-9-]+)-(association|icon|statement|city|classic)\.jpg": "([^"]+)"/g)]
  .map((m) => [`${m[1]}|${m[2]}`, m[3].toLowerCase()]));
const TILE_NICK = { BKN: "nets", GSW: "warriors", LAC: "clippers", MIN: "timberwolves", NOP: "pelicans", OKC: "thunder", PHI: "76ers", POR: "trail-blazers", SAS: "spurs", MIA: "heat", ORL: "magic", SAC: "kings", UTA: "jazz" };
// Closet captions that do not read well inside "the ___ Edition jersey".
const REWORD = { "purple glow on black": "black with a purple glow" };
const DESC = {};
for (const [slug, tri] of Object.entries(TEAMS)) {
  const s = fs.readFileSync(`content/posts/${slug}-uniform-schedule-2026-27.md`, "utf8");
  DESC[tri] = {};
  for (const m of s.matchAll(/alt="[^"]*? (Association|Icon|Statement|City|Classic|Specter) Edition jersey for 2026-27: ([^"]+)"/g)) {
    const call = m[1] === "Association" ? "Association White" : `${m[1]} Edition`;
    DESC[tri][call] ||= REWORD[m[2]] || m[2];
  }
}
// "the kelly green Icon Edition jersey", "the white Association Edition jersey with teal pinstripes"
function jersey(tri, call, detail) {
  if (!call) return null;
  if (call === "Vice City Edition") return `the one-night Vice City jersey${detail ? ` (${detail})` : ""}`;
  const key = (call.match(/^(Association|Icon|Statement|City|Classic)/) || [])[1]?.toLowerCase();
  const desc = DESC[tri][call] || (key && TILE[`${TILE_NICK[tri] || NAME[tri].toLowerCase()}|${key}`]);
  let out;
  if (!desc) out = `the ${lab(call)} jersey`;
  else {
    const [head0, ...tail] = desc.split(" with ");
    const head = head0.replace(/ pinstripes$/, " pinstriped");
    out = `the ${head} ${lab(call)} jersey${tail.length ? ` with ${tail.join(" with ")}` : ""}`;
  }
  return detail ? `${out} (${detail})` : out;
}

function teamGames(tri) {
  return games.filter((g) => g.a === tri || g.h === tri).sort((x, y) => x.d.localeCompare(y.d)).map((g) => {
    const home = g.h === tri;
    const oTri = home ? g.a : g.h;
    const w = WORN[`${g.d} ${g.a}@${g.h}`];
    const played = Boolean(w && w.score);
    const sched = ANN[tri]?.games?.[g.d] || null;
    const side = played ? (home ? w.home : w.away) || {} : {};
    const r = { ...g, home, oTri, opp: NAME[oTri], sched, played, qf: isQF(g), sf: isSF(g), qfLoser: QF_LOSER.has(`${g.d}|${g.a}|${g.h}`), cupAdded: CUP_ADDED.has(g.d) };
    if (played) {
      r.mine = home ? w.score.home : w.score.away;
      r.theirs = home ? w.score.away : w.score.home;
      r.won = r.mine > r.theirs;
      r.ot = Boolean(w.ot);
      r.confirmed = Boolean(w.confirmed);
      r.worn = side.call || sched;
      r.detail = side.detail;
      const oside = (home ? w.away : w.home) || {};
      r.oppWorn = oside.call || ANN[oTri]?.games?.[g.d] || null;
    }
    return r;
  });
}

const where = (r) => `${r.home ? "vs" : "at"} the ${r.opp}`;
const result = (r) => `a ${Math.max(r.mine, r.theirs)}-${Math.min(r.mine, r.theirs)}${r.ot ? " overtime" : ""} ${r.won ? "win" : "loss"} ${r.home ? (r.won ? "over" : "to") : "at"} the ${r.opp}`;

function nowParagraph(tri, short, rows) {
  const last = rows.filter((r) => r.played).at(-1);
  const next = rows.find((r) => !r.played && r.d >= today);

  let p = `**Updated ${dayFmt(today)}.** `;
  if (last) {
    const when = `${result(last)} on ${dayFmt(last.d)}`;
    if (!last.confirmed) {
      p += `The ${short} were scheduled to wear ${jersey(tri, last.sched)} in their last game, ${when}; we confirm the jersey from the game photos the morning after.`;
    } else {
      p += `The ${short} wore ${jersey(tri, last.worn, last.detail)} in their last game, ${when}`;
      p += last.worn !== last.sched && last.sched ? `, a change from the scheduled ${jersey(tri, last.sched)}.` : ".";
    }
  }
  if (next) {
    const opp = jersey(next.oTri, ANN[next.oTri]?.games?.[next.d]);
    p += ` Next is ${dayFmt(next.d)} ${next.home ? `at home against the ${next.opp}` : `at the ${next.opp}`}${next.qf ? " in the NBA Cup quarterfinal" : ""}`;
    if (next.sched) p += `, in ${jersey(tri, next.sched)}${opp ? `, with the ${next.opp} in ${opp}` : ""}.`;
    else p += `. The jersey call for that game is not posted yet${next.cupAdded ? ": the league added it to the schedule after NBA Cup group play ended" : ""}, and we add it when the ${short} or the league post it.`;
  } else {
    p += ` The regular season is over.`;
  }
  return p;
}

// --hub-only rewrites the NBA hub and leaves the 30 team posts alone.
const hubOnly = process.argv.includes("--hub-only");
let done = 0;
for (const [slug, tri] of Object.entries(hubOnly ? {} : TEAMS)) {
  const path = `content/posts/${slug}-uniform-schedule-2026-27.md`;
  const ann = ANN[tri];
  const rows = teamGames(tri);
  const missing = rows.filter((r) => !r.sched && !r.cupAdded);
  if (!ann || ann.partial || missing.length) { console.log(`- ${slug}: schedule not complete (${missing.length} games without a call), skipped`); continue; }

  let s = fs.readFileSync(path, "utf8");
  const orig = s;
  const short = SKIP.has(slug) ? NAME[tri] : (s.match(/we log the (.+?) (?:jersey|uniform) for every game/) || [])[1] || NAME[tri];

  const called = rows.filter((r) => r.sched);
  const tally = {};
  for (const r of called) {
    const t = (tally[r.sched] ||= { n: 0, h: 0, a: 0, worn: 0, rows: [] });
    t.n++; r.home ? t.h++ : t.a++; t.rows.push(r);
  }
  const played = rows.filter((r) => r.played);
  const seen = played.filter((r) => r.confirmed);
  const wornTally = {};
  for (const r of seen) wornTally[r.worn] = (wornTally[r.worn] || 0) + 1;
  for (const [c, n] of Object.entries(wornTally)) if (tally[c]) tally[c].worn = n;
  const ranked = Object.entries(tally).sort((x, y) => y[1].n - x[1].n || ORDER.indexOf(x[0]) - ORDER.indexOf(y[0]));
  const [topCall, top] = ranked[0];
  const city = tally["City Edition"], specter = tally["Specter Edition"], classic = tally["Classic Edition"];
  const W = played.filter((r) => r.won).length, L = played.length - W;
  const changed = seen.filter((r) => r.sched && r.worn !== r.sched);
  const homeN = rows.filter((r) => r.home).length;

  // --- intro: season so far
  let upd = `**Season so far:** ${played.length} games played, ${W}-${L}.`;
  const wornList = Object.entries(wornTally).sort((x, y) => y[1] - x[1] || ORDER.indexOf(x[0]) - ORDER.indexOf(y[0]));
  if (wornList.length) {
    const schedPlayed = {};
    for (const r of seen) if (r.sched) schedPlayed[r.sched] = (schedPlayed[r.sched] || 0) + 1;
    upd += ` They have worn ${list(wornList.map(([c, n]) => `the ${lab(c)} ${times(n)}${schedPlayed[c] !== n ? ` (${schedPlayed[c] || 0} scheduled)` : ""}`))}`;
    upd += changed.length
      ? `. ${cap(num(changed.length))} ${changed.length === 1 ? "game was a change" : "games were changes"} from the schedule: ${list(changed.map((r) => `${fmt(r.d)} ${where(r)}, ${lab(r.worn)} for ${lab(r.sched)}`))}.`
      : `, every game as scheduled.`;
  }
  if (played.length > seen.length) upd += ` ${cap(num(played.length - seen.length))} played ${played.length - seen.length === 1 ? "game is" : "games are"} still waiting on photo confirmation.`;
  upd += ` For the full season the ${lab(topCall)} is scheduled most, ${top.n} games.`;
  const specials = rows.filter((r) => !r.played && r.d >= today && r.sched && !BASIC.has(r.sched));
  if (specials.length) {
    const sp = specials[0];
    const t = tally[sp.sched];
    const first = !t.worn;
    const left = specials.filter((r) => r.sched === sp.sched).length;
    upd += ` The next special night is **${dayFmt(sp.d)} ${where(sp)}**: ${jersey(tri, sp.sched)}${first ? `, its first game of the season` : ""}${left > 1 ? `, the first of ${num(left)} ${lab(sp.sched)} games left` : `, the last ${lab(sp.sched)} game on the schedule`}.`;
    if (sp.sched === "Specter Edition") upd += ` The Specter is broken down in our [Specter Edition guide](/stories/nba-specter-edition-jerseys-2026-27).`;
  } else if (Object.keys(tally).some((c) => !BASIC.has(c))) {
    upd += ` No City, Classic or Specter nights are left on the schedule.`;
  }
  upd += ` Every game is in the table below.`;

  // --- nba-now: the opening paragraph
  const lead = `This page has every jersey in the ${short} closet and the game-by-game record of what they wore, with each game updated the morning after.`;
  const now = `<!-- nba-now:start -->\n${nowParagraph(tri, short, rows)}${SKIP.has(slug) ? `\n\n${upd}` : ` ${lead}`}\n<!-- nba-now:end -->`;
  if (s.includes("<!-- nba-now:start -->")) {
    s = s.replace(/<!-- nba-now:start -->[\s\S]*?<!-- nba-now:end -->/, now);
  } else {
    const stale = /\n\nThe [^\n]+? open 2026-27 at [^\n]+? in October 2026\. This is the full [^\n]+?uniform schedule: every jersey in the closet, what each one is for, and a game-by-game record of when it goes on the floor\.\n/;
    const sixers = /\n\nThe 76ers wear the blue jersey more than anything else this season, 30 games\.[^\n]*\n/;
    if (stale.test(s)) s = s.replace(stale, `\n\n${now}\n`);
    else if (slug === "76ers" && sixers.test(s)) s = s.replace(sixers, `\n\n${now}\n`);
    else if (SKIP.has(slug)) s = s.replace(/^(---\n[\s\S]*?\n---\n)\n/, `$1\n${now}\n\n`);
    else { console.error(`✗ ${slug}: opening line not found`); process.exitCode = 1; continue; }
  }

  if (!SKIP.has(slug)) {
    const full = (s.match(/\*\*What are the (.+?) wearing tonight\?\*\*/) || [])[1];
    if (!full) { console.error(`✗ ${slug}: FAQ anchor not found`); process.exitCode = 1; continue; }

    const intro = `<!-- nba-uniform-counts:intro:start -->\n${upd}\n<!-- nba-uniform-counts:intro:end -->`;
    if (!s.includes("<!-- nba-uniform-counts:intro:start -->")) { console.error(`✗ ${slug}: intro block not found`); process.exitCode = 1; continue; }
    s = s.replace(/<!-- nba-uniform-counts:intro:start -->[\s\S]*?<!-- nba-uniform-counts:intro:end -->/, intro);

    // --- count grid
    const card = (label) => {
      const m = s.slice(s.indexOf("Uniform Closet for")).match(new RegExp(`<div style="background: (#[0-9A-Fa-f]{3,6}); color: (#[0-9A-Fa-f]{3,6});[^"]*"><div[^>]*>${label}</div>`));
      return m ? { bg: m[1], fg: m[2], border: /border: 1px solid/.test(m[0]) ? " border: 1px solid #dfe3ea;" : "" } : null;
    };
    const style = {
      "Association White": { bg: "#ffffff", fg: "#14284b", border: " border: 1px solid #dfe3ea;" },
      "Icon Edition": card("Icon Edition") || { bg: "#14284b", fg: "#ffffff", border: "" },
      "Statement Edition": card("Statement Edition") || { bg: "#2f6bed", fg: "#ffffff", border: "" },
      "City Edition": card("City Edition") || { bg: "#101010", fg: "#ffffff", border: "" },
      "Classic Edition": card("Classic Edition") || { bg: "#7a4a12", fg: "#ffffff", border: "" },
      "Specter Edition": card("Specter Edition") || { bg: "#1a1426", fg: "#ffffff", border: "" },
      // Heat one-night GTA VI "A Night in Vice City" uniform (Nov 18, 2026 vs Bucks).
      "Vice City Edition": { bg: "#1a1530", fg: "#ffffff", border: "" },
    };
    const box = (call, t) => {
      const st = style[call];
      return `  <div style="background: ${st.bg}; color: ${st.fg};${st.border} border-radius: 12px; padding: 16px 14px;"><div style="font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; opacity: 0.85;">${lab(call)}</div><div style="font-size: 2.2em; font-weight: 900; line-height: 1.1; margin-top: 6px;">${t.n}</div><div style="font-size: 0.85em; font-weight: 600; margin-top: 2px;">${t.h} home, ${t.a} road</div><div style="font-size: 0.85em; font-weight: 600; margin-top: 2px;">Worn ${t.worn} so far</div></div>`;
    };

    // NBA Cup note for the last December dates
    let cup;
    const qf = rows.find((r) => r.qf);
    const added = rows.filter((r) => r.cupAdded && !r.qf);
    const g82 = rows.find((r) => r.sf || r.qfLoser);
    if (qf && g82) {
      cup = `That covers all ${rows.length} of the ${short}' games${called.length < rows.length ? ` (${called.length} with a posted jersey call)` : ""}, including the NBA Cup quarterfinal, ${dayFmt(qf.d)} ${where(qf)}${qf.sched ? `, in ${jersey(tri, qf.sched)}` : ""}, and game 82, ${g82.sf ? "the NBA Cup semifinal" : "one more regular-season game against another quarterfinal loser"}, ${dayFmt(g82.d)} ${where(g82)}${g82.sched ? `, in ${jersey(tri, g82.sched)}` : ", with the jersey call not posted yet"}.`;
      cup += g82.sf ? ` The semifinal counts in the standings; the championship, ${CUP.championship}, does not.` : "";
    } else if (qf) {
      cup = `That covers ${rows.length} of the ${short}' 82 games${called.length < rows.length ? ` (${called.length} with a posted jersey call)` : ""}, including the NBA Cup quarterfinal, ${dayFmt(qf.d)} ${where(qf)}`;
      cup += qf.sched ? `, in ${jersey(tri, qf.sched)}.` : ".";
      if (!qf.played) {
        cup += ` Game 82 depends on that result. A win sends the ${short} to the semifinal, ${semisText}, which counts as game 82. A loss means one more regular-season game against another quarterfinal loser, on December 7, 9 or 10, with the date and opponent set after the quarterfinals. The championship, ${CUP.championship}, does not count in the standings.`;
      } else {
        cup += ` The ${short} ${qf.won ? "won it and play in the semifinal" : "lost it and play one more regular-season game against another quarterfinal loser"}; we add game 82 here as soon as the league dates it.`;
      }
    } else if (added.length) {
      const pending = added.filter((r) => !r.sched);
      cup = `That covers all ${rows.length} games. The last ${added.length === 2 ? "two" : num(added.length)}, ${list(added.map((r) => `${fmt(r.d)} ${where(r)}`))}, were added by the league after NBA Cup group play ended on ${fmt(CUP.groupPlayEnded)}, since the ${short} did not reach the knockout round.`;
      cup += pending.length
        ? ` ${pending.length === added.length ? "Their jersey calls are" : `The ${list(pending.map((r) => fmt(r.d)))} jersey call is`} not posted yet, so ${pending.length === 1 ? "it is" : "they are"} not in the count above, and we add ${pending.length === 1 ? "it" : "them"} when the ${short} or the league post the call.`
        : ` Both jersey calls are in the count above.`;
    } else {
      cup = `That covers all ${rows.length} dated games.`;
    }
    const grid = `<!-- nba-uniform-counts:grid:start -->
## How Many Times the ${short} Wear Each Jersey in 2026-27

<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 1.5em 0;">
${ranked.map(([c, t]) => box(c, t)).join("\n")}
</div>

The big number is how many games each jersey is scheduled for this season; the last line counts the games it has actually been worn, from the game photos. ${cup}
<!-- nba-uniform-counts:grid:end -->`;
    if (!s.includes("<!-- nba-uniform-counts:grid:start -->")) { console.error(`✗ ${slug}: grid block not found`); process.exitCode = 1; continue; }
    s = s.replace(/<!-- nba-uniform-counts:grid:start -->[\s\S]*?<!-- nba-uniform-counts:grid:end -->/, grid);

    // --- FAQ
    const datesOf = (t) => list(t.rows.map((r) => `${fmt(r.d)} ${where(r)}${r.played && r.confirmed ? (r.worn === r.sched ? " (worn)" : ` (changed to the ${lab(r.worn)})`) : ""}`));
    s = s.replace(/(\*\*What uniforms do the .+? have for 2026-27\?\*\*\n\n)[^\n]*\n/, (m, q) => {
      const have = ranked.map(([c]) => lab(c));
      return `${q}${list(have)}. ${cap(num(have.length))} jerseys in all for 2026-27, and the count grid above shows how many games each one gets and how many times it has been worn.\n`;
    });
    const next = rows.find((r) => !r.played && r.d >= today);
    s = s.replace(/(\*\*What are the .+? wearing tonight\?\*\*\n\n)[^\n]*\n/, (m, q) =>
      `${q}${next ? `The next ${short} game is ${dayFmt(next.d)} ${where(next)}, ${next.sched ? `in ${jersey(tri, next.sched)}` : "with the jersey call not posted yet"}. ` : ""}Every other night is in the game-by-game table above, and each row flips to what was actually worn the morning after.\n`);
    const last = played.at(-1);
    s = s.replace(/(\*\*Where can I see what the .+? wore last game\?\*\*\n\n)Right here\. ([^\n]*)\n/, (m, q, rest) => {
      const tail = rest.replace(/^Last game, [^.]*\. /, "");
      if (!last) return m;
      const what = last.confirmed ? `the ${short} wore ${jersey(tri, last.worn, last.detail)}` : `the ${short} were scheduled to wear ${jersey(tri, last.sched)}`;
      return `${q}Right here. Last game, ${result(last)} on ${fmt(last.d)}, ${what}. ${tail}\n`;
    });

    const faq = [];
    faq.push([`What jersey do the ${full} wear the most in 2026-27?`,
      `The ${lab(topCall)}, scheduled for ${top.n} of ${called.length} games with a posted call (${top.h} home, ${top.a} road), and worn ${times(top.worn)} so far. Then it goes ${ranked.slice(1).map(([c, t]) => `${lab(c)} ${t.n}`).join(", ")}.`]);
    if (city) faq.push([`When do the ${full} wear their City Edition jersey?`,
      `${cap(num(city.n))} ${city.n === 1 ? "game" : "games"}: ${datesOf(city)}.`]);
    if (specter) faq.push([`When do the ${full} wear the Specter Edition?`,
      `${cap(num(specter.n))} ${specter.n === 1 ? "game" : "games"}: ${datesOf(specter)}. The Specter Edition is Nike's new fifth uniform for the NBA's eight oldest franchises, and we break it down in our [Specter Edition guide](/stories/nba-specter-edition-jerseys-2026-27).`]);
    if (classic) faq.push([`When do the ${full} wear the Classic Edition?`,
      `${cap(num(classic.n))} ${classic.n === 1 ? "game" : "games"}: ${datesOf(classic)}.`]);
    faq.push([`Do the ${full} always wear white at home?`,
      `No. The Association white is scheduled for ${tally["Association White"]?.h || 0} of the ${poss(short)} ${homeN} home games this season. The rest of the home schedule goes to the color and alternate jerseys, so check the table for the night you are going.`]);
    const faqBlock = `<!-- nba-uniform-counts:faq:start -->\n${faq.map(([q, a]) => `**${q}**\n\n${a}`).join("\n\n")}\n<!-- nba-uniform-counts:faq:end -->`;
    if (s.includes("<!-- nba-uniform-counts:faq:start -->")) {
      s = s.replace(/<!-- nba-uniform-counts:faq:start -->[\s\S]*?<!-- nba-uniform-counts:faq:end -->/, faqBlock);
    } else {
      s = s.replace(/(## Frequently Asked Questions\n\n)/, `$1${faqBlock}\n\n`);
    }

    // --- Bottom Line
    const bottom = `<!-- nba-uniform-counts:bottom:start -->\nThe ${short} are ${W}-${L} through ${played.length} games${wornList.length ? `, and the ${lab(wornList[0][0])} has been on the floor most, ${times(wornList[0][1])}` : ""}. For the full season it is ${/^[AEIOU]/.test(lab(topCall)) ? "an" : "a"} ${lab(topCall)} year first, ${top.n} games, with ${list(ranked.slice(1).map(([c, t]) => `${t.n} ${lab(c)}`))}. This page logs what is actually worn every game, updated the morning after.\n<!-- nba-uniform-counts:bottom:end -->`;
    if (s.includes("<!-- nba-uniform-counts:bottom:start -->")) {
      s = s.replace(/<!-- nba-uniform-counts:bottom:start -->[\s\S]*?<!-- nba-uniform-counts:bottom:end -->/, bottom);
    } else {
      s = s.replace(/(## The Bottom Line\n\n)The [^\n]+? schedule for 2026-27 is set, all 80 dated games\.[^\n]*\n/, `$1${bottom}\n`);
    }

    // --- excerpt
    s = s.replace(/^excerpt: .*$/m, `excerpt: "What are the ${short} wearing tonight? Their 2026-27 jersey schedule, updated ${fmt(today)}: every game's uniform, last game and next, with counts."`);
  }

  if (s === orig) continue;
  s = s.replace(/^updatedDate:\s*['"]?\d{4}-\d{2}-\d{2}['"]?\s*$/m, `updatedDate: "${today}"`);
  fs.writeFileSync(path, s);
  done++;
  console.log(`✓ ${slug}`);
}

// ---------------------------------------------------------------------------
// The NBA hub (content/posts/nba-uniform-schedule-2026-27.md): a dated top
// paragraph, the special jerseys in the next seven days, the NBA Cup knockout
// state, and each club row's next game. Blocks: nba-hub-now, nba-hub-teams.
{
  const path = "content/posts/nba-uniform-schedule-2026-27.md";
  let s = fs.readFileSync(path, "utf8");
  const orig = s;
  const page = (tri) => `/stories/${SLUG[tri]}-uniform-schedule-2026-27`;
  const link = (tri) => `[${NAME[tri]}](${page(tri)})`;
  const lastNight = Object.keys(WORN).filter((k) => WORN[k].score && k.slice(0, 10) <= today).sort().at(-1)?.slice(0, 10);
  const lastGames = Object.entries(WORN).filter(([k, w]) => k.startsWith(lastNight) && w.score);
  const lastConfirmed = lastGames.filter(([, w]) => w.confirmed).length;
  const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const weekEnd = addDays(today, 7);

  // tonight: the first date from today on with a game not yet played
  const jshort = (tri, call) => (call ? jersey(tri, call).replace(/^the /, "").replace(/ jersey(?= with|$)/, "") : "jersey call not posted yet");
  const night = games.filter((g) => g.d >= today && !WORN[`${g.d} ${g.a}@${g.h}`]?.score).map((g) => g.d).sort()[0];
  const nightGames = night ? games.filter((g) => g.d === night).sort((x, y) => x.h.localeCompare(y.h)) : [];
  const isTonight = night === today;
  const nightRows = nightGames.map((g) => `| ${link(g.a)} at ${link(g.h)}${isQF(g) ? " (NBA Cup)" : isSF(g) ? " (NBA Cup semifinal)" : ""} | ${jshort(g.a, ANN[g.a]?.games?.[g.d])} | ${jshort(g.h, ANN[g.h]?.games?.[g.d])} |`);
  const nightBlock = night
    ? `### ${isTonight ? `What NBA Teams Are Wearing Tonight (${dayFmt(night)})` : `What NBA Teams Wear Next: ${dayFmt(night)}`}\n\n| Game | Road Team Wears | Home Team Wears |\n|---|---|---|\n${nightRows.join("\n")}\n\nEvery jersey here is the call on the NBA's official uniform schedule, and we confirm what was actually worn from the game photos the next morning on the [NBA uniform tracker](/stories/nba-uniform-tracker-2026-27).`
    : "The 2026-27 regular season is complete.";
  const nightSpecial = nightGames.flatMap((g) => [[g.a, g.h, false], [g.h, g.a, true]]).filter(([tri]) => { const c = ANN[tri]?.games?.[night]; return c && !BASIC.has(c); });
  // The first line answers "what are NBA teams wearing tonight" (Search Console
  // 12/11: "nba jersey schedule" at position 3 but 1.3% CTR). The Cup
  // championship is not in the schedule file, so on its date the lead names it
  // from CUP.championshipGame.
  const champ = CUP.championshipGame?.date === today ? CUP.championshipGame : null;
  const nightCount = nightGames.length === 1 ? "one game" : `${num(nightGames.length)} games`;
  const nightSpecialText = nightSpecial.length ? `; the special jerseys are ${list(nightSpecial.map(([tri, o, home]) => `the ${NAME[tri]} in ${jersey(tri, ANN[tri].games[night])} ${home ? "against" : "at"} the ${NAME[o]}`))}` : ", all in Association, Icon or Statement jerseys";
  const lead = champ
    ? `**What NBA teams are wearing tonight (${dayFmt(today)}):** the only game is the NBA Cup Championship, ${champ.text}${champ.story ? ` ([the full jersey matchup](${champ.story}))` : ""}.${night ? ` The next regular-season slate is ${dayFmt(night)}, ${nightCount}, with both teams' jerseys in the table below${nightSpecialText}.` : ""}`
    : night
      ? `**What NBA teams are wearing ${isTonight ? `tonight (${dayFmt(night)})` : `next (${dayFmt(night)})`}:** ${nightCount}, with both teams' jerseys in the table below${nightSpecialText}.`
      : "";
  const answer = `${lead ? `${lead} ` : ""}The 2026-27 NBA jersey schedule gives every club a call for every game, from the NBA's official uniform schedule, rotating the white Association, the Icon, the Statement and the City Edition, with Classic and Specter nights for a few teams. Every team's jersey for every game is on its page below, updated the morning after each game.`;

  let p = `**Updated ${dayFmt(today)}.** Every club page below opens with what that team wore in its last game and what it wears next, and its game-by-game table flips each played game to the jersey actually worn, the morning after.`;
  if (lastNight) p += ` The latest night logged is ${dayFmt(lastNight)}: ${num(lastGames.length)} ${lastGames.length === 1 ? "game" : "games"}, ${lastConfirmed === lastGames.length ? "every jersey confirmed from the game photos" : `${num(lastConfirmed)} confirmed from the game photos so far`}, all on the [daily uniform tracker](/stories/nba-uniform-tracker-2026-27).`;

  // special jerseys in the next seven days
  const upcoming = games.filter((g) => g.d > (lastNight || "") && g.d >= today && g.d <= weekEnd && !WORN[`${g.d} ${g.a}@${g.h}`]?.score)
    .sort((x, y) => x.d.localeCompare(y.d) || x.h.localeCompare(y.h));
  const spec = [];
  for (const g of upcoming) for (const [tri, oTri, home] of [[g.h, g.a, true], [g.a, g.h, false]]) {
    const call = ANN[tri]?.games?.[g.d];
    if (call && !BASIC.has(call)) spec.push(`- **${dayFmt(g.d)}:** the ${link(tri)} in ${jersey(tri, call)}, ${home ? "at home against" : "at"} the ${NAME[oTri]}`);
  }
  let week = `**Special jerseys this week (${fmt(today)} to ${fmt(weekEnd)}):**\n\n` + (spec.length ? spec.join("\n") : "- None scheduled. Every game is an Association, Icon or Statement night.");

  // NBA Cup
  const qf = Object.keys(CUP.quarterfinals).map((k) => { const [d, a, h] = k.split("|"); return { d, a, h, w: WORN[`${d} ${a}@${h}`] }; });
  const qfLine = (g) => {
    const ja = jersey(g.a, ANN[g.a]?.games?.[g.d]), jh = jersey(g.h, ANN[g.h]?.games?.[g.d]);
    if (g.w?.score) return `${dayFmt(g.d)}: ${link(g.a)} ${g.w.score.away}, ${link(g.h)} ${g.w.score.home}`;
    return `${dayFmt(g.d)}: ${link(g.a)} at ${link(g.h)}${ja && jh ? `, the ${NAME[g.h]} in ${jh} and the ${NAME[g.a]} in ${ja}` : ""}`;
  };
  const sf = Object.keys(SEMIS).map((k) => { const [d, a, h] = k.split("|"); return { d, a, h, k, w: WORN[`${d} ${a}@${h}`] }; });
  const sfLine = (g) => {
    const ja = jersey(g.a, ANN[g.a]?.games?.[g.d]), jh = jersey(g.h, ANN[g.h]?.games?.[g.d]);
    if (g.w?.score) return `${SEMIS[g.k]} semifinal, ${dayFmt(g.d)}: ${link(g.a)} ${g.w.score.away}, ${link(g.h)} ${g.w.score.home}`;
    return `${SEMIS[g.k]} semifinal, ${dayFmt(g.d)}${CUP.semifinalTimes?.[g.k] ? `, ${CUP.semifinalTimes[g.k]}` : ""}: ${link(g.a)} at ${link(g.h)}${ja && jh ? `, the ${NAME[g.h]} in ${jh} and the ${NAME[g.a]} in ${ja}` : ""}`;
  };
  const sfBlock = sf.length
    ? `The semifinals, also at the higher seed's arena and also counting in the standings:\n\n${sf.map((g) => `- ${sfLine(g)}`).join("\n")}\n\n`
    : `The semifinals are ${semisText}. `;
  const qfl = [...QF_LOSER].map((k) => { const [d, a, h] = k.split("|"); return { d, a, h }; });
  const qflText = qfl.length
    ? `The four quarterfinal losers play their 82nd game ${qfl.every((g) => g.d === qfl[0].d) ? dayFmt(qfl[0].d) : "in December"}: ${list(qfl.map((g) => { const ja = jersey(g.a, ANN[g.a]?.games?.[g.d]), jh = jersey(g.h, ANN[g.h]?.games?.[g.d]); return `${link(g.a)} at ${link(g.h)}${ja && jh ? ` (the ${NAME[g.h]} in ${jh}, the ${NAME[g.a]} in ${ja})` : ""}`; }))}. `
    : "";
  const cup = `**NBA Cup:** group play ended ${dayFmt(CUP.groupPlayEnded)}. The quarterfinals are at the higher seed's arena, with jerseys from the league's posted calls:\n\n${qf.map((g) => `- ${qfLine(g)}`).join("\n")}\n\n${sfBlock}${qflText}The championship is ${CUP.championship}; it does not count in the standings. The other 22 clubs got two more regular-season games each, on ${list(CUP.nonKnockoutGames.map(fmt))}; those jersey calls are on each club page as soon as they are posted.`;

  const hubNow = `<!-- nba-hub-now:start -->\n${answer}\n\n${nightBlock}\n\n${p}\n\n${week}\n\n${cup}\n<!-- nba-hub-now:end -->`;
  if (s.includes("<!-- nba-hub-now:start -->")) {
    s = s.replace(/<!-- nba-hub-now:start -->[\s\S]*?<!-- nba-hub-now:end -->/, hubNow);
  } else {
    const staleTop = /\n\nEvery NBA club's 2026-27 uniform schedule, in one place\.[^\n]*\n\n\*\*New, October 26, 2026:[^\n]*\n\n\*\*Update, October 19, 2026:[^\n]*\n/;
    if (!staleTop.test(s)) { console.error("✗ hub: opening not found"); process.exitCode = 1; }
    s = s.replace(staleTop, `\n\nEvery NBA club's 2026-27 uniform schedule, in one place.\n\n${hubNow}\n\nThe full jersey schedule for all 30 clubs came out October 19, the day before opening night, a call for every game. Here is how the season breaks down.\n`);
  }

  // club rows: the right-hand label becomes each club's next game
  const short2 = (tri, call) => {
    if (!call) return "jersey TBA";
    const j = jersey(tri, call).replace(/^the /, "").replace(/ jersey( with .*)?$/, "").replace(" Edition", "");
    return j;
  };
  s = s.replace(/(<a href="\/stories\/([a-z0-9-]+)-uniform-schedule-2026-27"[^>]*>[^<]+<\/a><span style="font-size: 12px; color: #2f6bed; font-weight: 700; white-space: (?:nowrap|normal; text-align: right);">)[^<]*(<\/span>)/g, (m, a, slug, b) => {
    const tri = TEAMS[slug];
    if (!tri) return m;
    const nx = teamGames(tri).find((r) => !r.played && r.d >= today);
    if (!nx) return `${a}Season complete${b}`;
    const [, mo, d] = nx.d.split("-").map(Number);
    return `${a}Next: ${MONTH[mo].slice(0, 3)} ${d} ${nx.home ? "vs" : "at"} ${nx.opp}, ${short2(tri, nx.sched)}${b}`;
  });
  s = s.replace(/white-space: nowrap;">Next:/g, 'white-space: normal; text-align: right;">Next:');

  // all 30 clubs: one table row each
  const FULL = {
    ATL: "Atlanta Hawks", BOS: "Boston Celtics", BKN: "Brooklyn Nets", CHA: "Charlotte Hornets", CHI: "Chicago Bulls",
    CLE: "Cleveland Cavaliers", DAL: "Dallas Mavericks", DEN: "Denver Nuggets", DET: "Detroit Pistons", GSW: "Golden State Warriors",
    HOU: "Houston Rockets", IND: "Indiana Pacers", LAC: "LA Clippers", LAL: "Los Angeles Lakers", MEM: "Memphis Grizzlies",
    MIA: "Miami Heat", MIL: "Milwaukee Bucks", MIN: "Minnesota Timberwolves", NOP: "New Orleans Pelicans", NYK: "New York Knicks",
    OKC: "Oklahoma City Thunder", ORL: "Orlando Magic", PHI: "Philadelphia 76ers", PHX: "Phoenix Suns", POR: "Portland Trail Blazers",
    SAC: "Sacramento Kings", SAS: "San Antonio Spurs", TOR: "Toronto Raptors", UTA: "Utah Jazz", WAS: "Washington Wizards",
  };
  const SPECIAL = new Set(["City Edition", "Classic Edition", "Specter Edition", "Vice City Edition"]);
  let specTotal = 0, specLeft = 0;
  const rows30 = Object.entries(TEAMS).sort((x, y) => FULL[x[1]].localeCompare(FULL[y[1]])).map(([slug, tri]) => {
    const tg = teamGames(tri);
    const homeTally = {};
    for (const r of tg.filter((r) => r.home && r.sched)) homeTally[r.sched] = (homeTally[r.sched] || 0) + 1;
    const top = Object.entries(homeTally).sort((x, y) => y[1] - x[1] || ORDER.indexOf(x[0]) - ORDER.indexOf(y[0]))[0];
    const spec = tg.filter((r) => r.sched && SPECIAL.has(r.sched));
    const left = spec.filter((r) => !r.played && r.d >= today);
    specTotal += spec.length; specLeft += left.length;
    const nx = tg.find((r) => !r.played && r.d >= today);
    const next = nx ? `${fmt(nx.d).replace(/^(\w{3})\w*/, "$1")} ${nx.home ? "vs" : "at"} ${nx.opp}: ${jshort(tri, nx.sched)}` : "Season complete";
    return `| [${FULL[tri]}](${page(tri)}) | ${top ? `${jshort(tri, top[0])} (${top[1]} of ${tg.filter((r) => r.home).length})` : "-"} | ${spec.length}${spec.length ? (left.length ? ` (${left.length} left)` : " (all played)") : ""} | ${next} |`;
  });
  const teamsBlock = `<!-- nba-hub-teams:start -->\n| Team (Uniform Schedule) | Most-Scheduled Home Jersey | City, Classic & Specter Games | Next Game: Jersey |\n|---|---|---|---|\n${rows30.join("\n")}\n<!-- nba-hub-teams:end -->`;
  if (s.includes("<!-- nba-hub-teams:start -->")) s = s.replace(/<!-- nba-hub-teams:start -->[\s\S]*?<!-- nba-hub-teams:end -->/, () => teamsBlock);
  else { console.error("✗ hub: nba-hub-teams markers not found"); process.exitCode = 1; }

  const weekSpecials = spec.length;
  const faq = [
    [`What jersey are NBA teams wearing tonight?`, champ ? `Tonight's only game is the NBA Cup Championship, ${champ.text}.${night ? ` The next regular-season game day is ${dayFmt(night)}, with ${nightCount}; both jerseys for each are in the table at the top of this page.` : ""}` : night ? `${isTonight ? "Tonight" : `The next game day is ${dayFmt(night)}, and`} ${nightGames.length === 1 ? "one game is" : `${num(nightGames.length)} games are`} on the schedule${nightSpecial.length ? `, with special jerseys for ${list(nightSpecial.map(([tri]) => `the ${NAME[tri]}`))}` : ", every club in its Association, Icon or Statement Edition"}. Both jerseys for every game are in the table at the top of this page, from the NBA's official uniform schedule.` : "The 2026-27 regular season is complete."],
    [`What special NBA jerseys are being worn this week?`, weekSpecials ? `${cap(num(weekSpecials))} special-jersey ${weekSpecials === 1 ? "night is" : "nights are"} scheduled from ${fmt(today)} to ${fmt(weekEnd)}, listed by date at the top of this page.` : `None from ${fmt(today)} to ${fmt(weekEnd)}: every game is an Association, Icon or Statement night.`],
    [`How many City Edition, Classic and Specter games are left this NBA season?`, `${specLeft} of the ${specTotal} City, Classic and Specter Edition team-games on the 2026-27 schedule are still to be played. Each club's count is in the 30-team table on this page.`],
  ].map(([q, a]) => `**${q}**\n\n${a}`).join("\n\n");
  if (s.includes("<!-- nba-hub-faq:start -->")) s = s.replace(/<!-- nba-hub-faq:start -->[\s\S]*?<!-- nba-hub-faq:end -->/, () => `<!-- nba-hub-faq:start -->\n${faq}\n\n<!-- nba-hub-faq:end -->`);
  else { console.error("✗ hub: nba-hub-faq markers not found"); process.exitCode = 1; }

  // stale preseason lines
  s = s.replace("Every club page carries the full closet and the scheduled jersey for all 80 dated games,", "Every club page carries the full closet and the scheduled jersey for every game,");
  s = s.replace(/^excerpt: .*$/m, `excerpt: "NBA jersey schedule for tonight, updated ${fmt(today)}: both teams' jerseys for every game on the next slate, from the NBA's official uniform schedule, plus all 30 teams' 2026-27 jerseys for every game and the special jerseys this week."`);
  s = s.replace("30 clubs, one format, updated all season. Start with your team above.", "30 clubs, one format, updated the morning after every game. Start with your team above.");

  if (s !== orig) {
    s = s.replace(/^updatedDate:\s*['"]?\d{4}-\d{2}-\d{2}['"]?\s*$/m, `updatedDate: "${today}"`);
    fs.writeFileSync(path, s);
    console.log("✓ NBA hub");
  }
}
console.log(`${done} team posts updated (today = ${today})`);
