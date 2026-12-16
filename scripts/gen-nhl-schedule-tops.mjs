#!/usr/bin/env node
// Writes the in-season TOP of the 32 NHL team uniform schedule posts and the
// NHL hub (content/posts/nhl-uniform-schedule-2026-27.md) from data, so nobody
// hand-types "what they wore last game" into 33 pages.
//
//   node scripts/gen-nhl-schedule-tops.mjs            write all 32 + the hub
//   node scripts/gen-nhl-schedule-tops.mjs --dry      print the Bruins block, write nothing
//   node scripts/gen-nhl-schedule-tops.mjs --hub-only write the hub only, not the 32 team posts
//
// NIGHTLY: this runs automatically at the end of scripts/gen-nhl-schedule-tables.mjs,
// so `npm run nhl:daily` (tables -> tops -> tracker day sections) covers it. Order:
//   1. node scripts/nhl-game-photos.mjs <YYYYMMDD>     view the frames
//   2. add confirmed entries to scripts/data/nhl-game-log-2026-27.json
//   3. npm run nhl:daily
// Safe to re-run any number of times: every write replaces only what sits between
// its markers (or the one FAQ answer / bottom-line paragraph named below), and
// updatedDate moves to today (Pacific) only on a page whose text actually changed.
//
// What it writes, per team post:
//   - <!-- nhl-top:start --> ... <!-- nhl-top:end --> right under the frontmatter:
//     sentence 1 = what the team wore in its most recent CONFIRMED game (opponent,
//     score, arena, date); sentence 2 = the next game (date, opponent, home/road,
//     expected sweater, color first). Then a box: season-so-far counts per sweater
//     (confirmed games only), the next special night from the game log, and any
//     outdoor game (outdoorGames in the words file). First run swaps out the
//     preseason intro ("The X open 2026-27 ..." + "We build these before the season ...").
//   - the answers to "What are the <Team> wearing tonight?" and
//     "Where can I see what the <Team> wore last game?"
//   - the first paragraph under "## The Bottom Line"
//   - the frontmatter excerpt (in-season wording)
// And on the hub: <!-- nhl-hub-top:start/end --> (date, last night's specials,
// this week's special nights, outdoor games) and <!-- nhl-hub-teams:start/end -->
// (all 32 links, each with its last sweater and next game).
//
// Data: scripts/data/nhl-game-log-2026-27.json (what was worn / is announced),
// scripts/data/nhl-sweater-words-2026-27.json (color-first sweater names),
// content/data/nhl-teams.json (names, slugs), and the NHL's own club schedule feed
// (api-web.nhle.com/v1/club-schedule-season/<TRI>/20262027) for dates, arenas and scores.
// A sweater only counts as worn when its log entry says confirmed: true.

import fs from "node:fs";

// api-web.nhle.com answers Node's default fetch (User-Agent "node") with HTTP 429;
// a curl-style User-Agent gets a normal 200.
const NHL_HEADERS = { "User-Agent": "curl/8.7.1", Accept: "application/json" };

const dry = process.argv.includes("--dry");
// --hub-only: rebuild the NHL hub and leave the 32 team posts alone.
const hubOnly = process.argv.includes("--hub-only");
const LOGFILE = JSON.parse(fs.readFileSync("scripts/data/nhl-game-log-2026-27.json", "utf8"));
const LOG = LOGFILE.games;
const WORDS = JSON.parse(fs.readFileSync("scripts/data/nhl-sweater-words-2026-27.json", "utf8"));
const TEAMS = JSON.parse(fs.readFileSync("content/data/nhl-teams.json", "utf8")).teams;
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
const HUB = "content/posts/nhl-uniform-schedule-2026-27.md";
const warnings = [];

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const WEEKDAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const dt = (d) => new Date(d + "T12:00:00Z");
const longDate = (d) => `${WEEKDAYS[dt(d).getUTCDay()]}, ${MONTHS[dt(d).getUTCMonth()]} ${dt(d).getUTCDate()}`;
const longDateYear = (d) => `${longDate(d)}, ${dt(d).getUTCFullYear()}`;
const shortDate = (d) => `${MONTHS[dt(d).getUTCMonth()].slice(0, 3)} ${dt(d).getUTCDate()}`;
const addDays = (d, n) => { const x = dt(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const ordinal = (n) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const esc = (s) => s.replace(/&(?!amp;|#)/g, "&amp;");

// ---------- sweater words ----------
function sweaterOf(tri, call, isHome) {
  const w = WORDS.teams[tri];
  if (!call) return { id: isHome ? "home" : "road", phrase: isHome ? w.home : w.road, light: !isHome };
  const clean = call.replace(/ Debut$/, "");
  const id = w.calls[clean];
  if (!id) {
    warnings.push(`${tri}: call "${call}" has no entry in nhl-sweater-words-2026-27.json (raw call text used)`);
    return { id: clean, phrase: clean, light: /white|cream/i.test(clean) };
  }
  if (id === "home") return { id, phrase: w.home, light: false };
  if (id === "road") return { id, phrase: w.road, light: true };
  const s = w.sweaters[id];
  return { id, phrase: s.phrase, light: !!s.light };
}
// "the black home sweater", "the black home sweater on the road", "the white road sweater at home"
function wornPhrase(sw, isHome) {
  if (sw.id === "home" && !isHome) return `the ${sw.phrase} on the road`;
  if (sw.id === "road" && isHome) return `the ${sw.phrase} at home`;
  return `the ${sw.phrase}`;
}

// ---------- NHL feed ----------
async function clubSchedule(tri) {
  for (let attempt = 1; ; attempt++) {
    const url = `https://api-web.nhle.com/v1/club-schedule-season/${tri}/20262027`;
    const res = await fetch(url, { headers: NHL_HEADERS });
    if (res.ok) {
      const text = await res.text();
      let data = null;
      try { data = JSON.parse(text); } catch { /* HTML error page with a 200: retry */ }
      if (data) return data.games.filter((g) => g.gameType === 2).sort((a, b) => a.startTimeUTC.localeCompare(b.startTimeUTC));
    } else if (res.status !== 429 && res.status < 500) {
      throw new Error(`${tri}: NHL API answered HTTP ${res.status} ${res.statusText} for ${url}`);
    }
    if (attempt >= 8) throw new Error(`${tri}: NHL API did not return JSON after 8 tries (last answer HTTP ${res.status} ${res.statusText}) for ${url}`);
    await new Promise((r) => setTimeout(r, 5000 * attempt));
  }
}
const isFinal = (g) => ["OFF", "FINAL"].includes(g.gameState);

// One team's season, joined with the log.
function season(tri, games) {
  return games.map((g) => {
    const home = g.homeTeam.abbrev === tri;
    const oppTri = home ? g.awayTeam.abbrev : g.homeTeam.abbrev;
    const key = `${g.gameDate} ${g.awayTeam.abbrev}@${g.homeTeam.abbrev}`;
    const entry = LOG[key] ?? {};
    const side = (home ? entry.home : entry.away) ?? {};
    const oppSide = (home ? entry.away : entry.home) ?? {};
    const sw = sweaterOf(tri, side.call, home);
    const oppSw = TEAMS[oppTri] && WORDS.teams[oppTri] ? sweaterOf(oppTri, oppSide.call, !home) : null;
    const final = isFinal(g);
    const us = home ? g.homeTeam.score : g.awayTeam.score;
    const them = home ? g.awayTeam.score : g.homeTeam.score;
    const lp = g.gameOutcome?.lastPeriodType;
    return {
      date: g.gameDate, home, oppTri, opp: TEAMS[oppTri]?.name ?? oppTri, venue: g.venue?.default ?? "",
      sw, oppSw, special: !["home", "road"].includes(sw.id), announced: !!side.call,
      final, confirmed: !!entry.confirmed, us, them, won: final && us > them,
      extra: lp === "OT" ? " overtime" : lp === "SO" ? " shootout" : "",
    };
  });
}

// ---------- team page ----------
function teamTop(tri, rows) {
  const t = TEAMS[tri];
  const nick = t.short;
  const played = rows.filter((r) => r.final);
  const confirmed = played.filter((r) => r.confirmed);
  const last = confirmed.at(-1);
  const lastFinal = played.at(-1);
  const next = rows.find((r) => !r.final);

  // sentence 1: last game
  let s1;
  if (last) {
    // "an 8-2 win", "an 11-3 loss": the article follows how the first number sounds.
    const art = (n) => (/^(8|11|18)$/.test(String(n)) ? "an" : "a");
    const res = last.won ? `${art(last.us)} ${last.us}-${last.them}${last.extra} win over the ${last.opp}` : `${art(last.them)} ${last.them}-${last.us}${last.extra} loss to the ${last.opp}`;
    s1 = `The ${t.name} wore ${wornPhrase(last.sw, last.home)} in their last game, ${res} at ${last.venue} on ${longDate(last.date)}.`;
    if (lastFinal && lastFinal !== last) s1 += ` (The sweater from ${longDate(lastFinal.date)} against the ${lastFinal.opp} is being checked against game photos and goes up the morning after.)`;
  } else {
    s1 = `The ${t.name} have not played a logged game yet this season.`;
  }
  // sentence 2: next game
  let s2 = "";
  if (next) {
    const when = next.date === TODAY ? `tonight, ${longDate(next.date)}` : longDate(next.date);
    const where = next.home ? `at home against the ${next.opp} at ${next.venue}` : `on the road against the ${next.opp} at ${next.venue}`;
    const verb = next.announced ? `are scheduled to wear` : `are expected in`;
    s2 = `Next up is ${when}, ${where}, and the ${nick} ${verb} ${wornPhrase(next.sw, next.home)}.`;
    if (!next.home && next.oppSw?.light && next.sw.id === "road") {
      s2 += ` The ${TEAMS[next.oppTri].short} wear their ${next.oppSw.phrase} that night, so the ${nick} are likely to wear a dark sweater instead; we confirm it from game photos.`;
    }
  } else {
    s2 = `The ${nick} regular season is complete.`;
  }

  // counts
  const counts = new Map();
  for (const r of confirmed) {
    const k = r.sw.id;
    if (!counts.has(k)) counts.set(k, { phrase: r.sw.phrase, n: 0 });
    counts.get(k).n++;
  }
  const countRows = [...counts.values()].sort((a, b) => b.n - a.n);

  // next special night (announced in the log), and outdoor games
  const nextSpecial = rows.find((r) => !r.final && r.special);
  let specialTxt;
  if (nextSpecial) {
    const nth = rows.filter((r) => r.sw.id === nextSpecial.sw.id && r.date <= nextSpecial.date).length;
    specialTxt = `${longDate(nextSpecial.date)} ${nextSpecial.home ? "vs." : "at"} the ${nextSpecial.opp}: the ${nextSpecial.sw.phrase}, its ${ordinal(nth)} night this season.`;
  } else {
    specialTxt = `None announced yet. Third jersey nights go into the game log below as soon as the ${nick} announce them.`;
  }
  const outdoor = WORDS.outdoorGames.filter((o) => (o.home === tri || o.away === tri) && o.date >= TODAY).map((o) => {
    const isHome = o.home === tri;
    const opp = TEAMS[isHome ? o.away : o.home].name;
    const sw = o.sweatersRevealed ? `, in the ${sweaterOf(tri, o.event, isHome).phrase}` : `. The sweaters have not been unveiled yet`;
    const link = o.story ? ` <a href="${o.story}" style="color: #2f6bed; font-weight: 700;">Every detail</a>` : "";
    return `${longDate(o.date)}: the ${o.event} ${isHome ? "against" : "at"} the ${opp} at ${o.venue}${sw}.${link}`;
  });

  const label = (txt) => `<span style="flex: 0 0 132px; font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1.4px; color: #8892a0;">${txt}</span>`;
  const line = (lab, body) => `<div style="display: flex; align-items: baseline; gap: 12px; padding: 9px 4px; border-bottom: 1px solid #eef0f4;">${label(lab)}<span style="flex: 1 1 auto; color: #14284b; font-weight: 600;">${body}</span></div>`;
  const countsHtml = countRows.length
    ? countRows.map((c) => `the ${c.phrase} <strong>${c.n}</strong>`).join(", ")
    : "No confirmed games yet.";
  const box = `<div style="margin: 1.5em 0; background: #ffffff; border: 1px solid #e3e7ec; border-radius: 14px; padding: 8px 18px 14px;"><p style="margin: 10px 0 6px; font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1.6px; color: #2f6bed;">${nick} Sweater Check, Updated ${esc(longDateYear(TODAY))}</p>`
    + line(`Season So Far`, `${countsHtml} <span style="color: #8892a0;">(${confirmed.length} of ${played.length} games played, each checked against game photos)</span>`)
    + line(`Next Special Night`, esc(specialTxt))
    + (outdoor.length ? line(`Outdoor Game`, outdoor.map(esc).join(" ")) : "")
    + `</div>`;

  const intro = `This is the full ${t.name} uniform schedule for 2026-27: every sweater in the closet, what each one is for, and a game-by-game log of all 84 games with the sweater worn and the final score, updated the morning after every game.`;
  const block = `<!-- nhl-top:start -->\n${s1} ${s2}\n\n${box}\n\n${intro}\n<!-- nhl-top:end -->`;

  // FAQ answers + bottom line
  const tonight = next
    ? `${next.date === TODAY ? "Tonight" : `Next game, ${longDate(next.date)}`}, ${next.home ? "at home against" : "on the road at"} the ${next.opp}: ${next.announced ? "scheduled" : "expected"} to wear ${wornPhrase(next.sw, next.home)}. Expected calls follow the league default (dark at home, white on the road) unless the ${nick} have announced a special, and every game is confirmed from game photos the morning after.`
    : `The ${nick} regular season is complete; every game and the sweater worn is in the log on this page.`;
  const lastAns = last
    ? `Right here. In their last game, on ${longDate(last.date)} against the ${last.opp}, the ${nick} wore ${wornPhrase(last.sw, last.home)}. Every played game is in the log above with the sweater and the final score. Every other club is in the [NHL uniform schedule hub](/stories/nhl-uniform-schedule-2026-27), and the [NHL daily uniform tracker](/stories/nhl-uniform-tracker-2026-27) shows both teams from every game.`
    : null;
  const specialCount = countRows.length - countRows.filter((c) => [WORDS.teams[tri].home, WORDS.teams[tri].road].includes(c.phrase)).length;
  const bottom = `Through ${confirmed.length} games the ${nick} have worn ${countRows.length} different sweater${countRows.length === 1 ? "" : "s"}${specialCount ? `, ${specialCount} of them special` : ""}. ${nextSpecial ? `The next special night is ${longDate(nextSpecial.date)} ${nextSpecial.home ? "against" : "at"} the ${nextSpecial.opp}, in the ${nextSpecial.sw.phrase}.` : `No other special night is announced yet.`} This page is updated the morning after every game.`;
  const excerpt = `What the ${nick} wore last game and wear next, how many times each sweater has been worn in 2026-27, and the sweater for all 84 games, checked against game photos.`;
  return { block, tonight, lastAns, bottom, excerpt, last, next, s1, s2 };
}

function applyTeam(path, tri, out) {
  let s = fs.readFileSync(path, "utf8");
  const before = s;
  const t = TEAMS[tri];
  if (s.includes("<!-- nhl-top:start -->")) {
    s = s.replace(/<!-- nhl-top:start -->[\s\S]*?<!-- nhl-top:end -->/, () => out.block);
  } else {
    // first run: the preseason opener paragraph becomes the block, the "We build these" paragraph goes
    const openRe = new RegExp(`^The ${t.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} open 2026-27 .*$`, "m");
    if (!openRe.test(s)) { warnings.push(`${tri}: no preseason opener paragraph and no nhl-top markers, top not written`); return false; }
    s = s.replace(openRe, () => out.block);
    s = s.replace(/^We build these before the season.*\n\n?/m, "");
  }
  const qTonight = new RegExp(`(\\*\\*What are the ${t.name.replace(/\./g, "\\.")} wearing tonight\\?\\*\\*\\n\\n)[^\\n]+`);
  if (qTonight.test(s)) s = s.replace(qTonight, (_, q) => q + out.tonight); else warnings.push(`${tri}: "wearing tonight" FAQ not found`);
  const qLast = new RegExp(`(\\*\\*Where can I see what the ${t.name.replace(/\./g, "\\.")} wore last game\\?\\*\\*\\n\\n)[^\\n]+`);
  if (out.lastAns) { if (qLast.test(s)) s = s.replace(qLast, (_, q) => q + out.lastAns); else warnings.push(`${tri}: "wore last game" FAQ not found`); }
  if (/^## The Bottom Line\n\n[^\n]+/m.test(s)) s = s.replace(/^(## The Bottom Line\n\n)[^\n]+/m, (_, h) => h + out.bottom);
  else warnings.push(`${tri}: no Bottom Line section`);
  s = s.replace(/^excerpt: .*$/m, () => `excerpt: ${JSON.stringify(out.excerpt)}`);
  if (s === before) return false;
  s = s.replace(/^updatedDate:\s*['"]?\d{4}-\d{2}-\d{2}['"]?\s*$/m, `updatedDate: "${TODAY}"`);
  fs.writeFileSync(path, s);
  return true;
}

// ---------- hub ----------
function hub(all) {
  // last night = latest date with confirmed games
  const confirmedKeys = Object.entries(LOG).filter(([, v]) => v.confirmed).map(([k]) => k);
  const lastDate = confirmedKeys.map((k) => k.split(" ")[0]).sort().at(-1);
  const totalConfirmed = confirmedKeys.length;
  const link = (tri) => `[${TEAMS[tri].name}](/stories/${TEAMS[tri].post})`;
  const specialsOn = (date, final) => {
    const out = [];
    for (const [k, v] of Object.entries(LOG)) {
      const [d, mu] = k.split(" ");
      if (d !== date) continue;
      if (final && !v.confirmed) continue;
      const [A, H] = mu.split("@");
      for (const [tri, side, isHome] of [[A, v.away, false], [H, v.home, true]]) {
        if (!side?.call || !WORDS.teams[tri]) continue;
        const sw = sweaterOf(tri, side.call, isHome);
        out.push(`${link(tri)} in ${wornPhrase(sw, isHome)} ${isHome ? "vs." : "at"} the ${TEAMS[isHome ? A : H].short}`);
      }
    }
    return out;
  };
  const lastGames = confirmedKeys.filter((k) => k.startsWith(lastDate + " ")).length;
  const lastSpecials = specialsOn(lastDate, true);
  const week = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(TODAY, i);
    const sp = specialsOn(d, false).filter(() => true);
    // skip today's games that are already final and logged (they belong to "last night")
    if (sp.length && !(d === lastDate)) week.push(`- **${longDate(d)}:** ${sp.join("; ")}.`);
  }
  const outdoor = WORDS.outdoorGames.filter((o) => o.date >= TODAY).map((o) =>
    `- **${longDateYear(o.date)}, ${o.event}:** ${link(o.away)} at ${link(o.home)}, ${o.venue}. ${o.sweatersRevealed ? `Both sweaters are revealed${o.story ? `: [every detail](${o.story})` : ""}.` : "The sweaters have not been unveiled yet."}`);

  // Tonight (or the next game day): every game with both sweaters, from the
  // club schedules joined with the game log.
  const allRows = Object.entries(all).flatMap(([tri, o]) => (o.rows ?? []).filter((r) => r.home).map((r) => ({ tri, ...r })));
  const night = allRows.filter((r) => !r.final && r.date >= TODAY).map((r) => r.date).sort()[0];
  const nightGames = night ? allRows.filter((r) => r.date === night).sort((a, b) => TEAMS[a.tri].name.localeCompare(TEAMS[b.tri].name)) : [];
  const isTonight = night === TODAY;
  const sideTxt = (sw, isHome, announced) => `${wornPhrase(sw, isHome).replace(/^the /, "")}${announced ? " (announced)" : ""}`;
  const nightRows = nightGames.map((r) => {
    const away = all[r.oppTri]?.rows?.find((x) => x.date === r.date && !x.home);
    return `| ${link(r.oppTri)} at ${link(r.tri)} | ${away ? sideTxt(away.sw, false, away.announced) : "white road sweater"} | ${sideTxt(r.sw, true, r.announced)} |`;
  });
  const nightSpecials = nightGames.flatMap((r) => {
    const away = all[r.oppTri]?.rows?.find((x) => x.date === r.date && !x.home);
    return [away?.special ? `the ${TEAMS[r.oppTri].short} in ${wornPhrase(away.sw, false)}` : null, r.special ? `the ${TEAMS[r.tri].short} in ${wornPhrase(r.sw, true)}` : null].filter(Boolean);
  });
  const lst = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
  const tonightBlock = night
    ? `### ${isTonight ? `What NHL Teams Are Wearing Tonight (${longDate(night)})` : `What NHL Teams Wear Next: ${longDate(night)}`}\n\n| Game | Road Team Wears | Home Team Wears |\n|---|---|---|\n${nightRows.join("\n")}\n\n"Announced" means the club has announced a special sweater for that game. Every other call is the league default, dark at home and white on the road, and every game is confirmed from game photos the morning after on the [NHL uniform tracker](/stories/nhl-uniform-tracker-2026-27).`
    : "The 2026-27 regular season is complete.";
  const answer = `**The 2026-27 NHL uniform schedule, in short:** NHL teams wear their dark sweater at home and white on the road unless a club announces a special night, such as a third jersey, a Hometown Remix sweater or an outdoor game. ${night ? `${isTonight ? "Tonight" : `On ${longDate(night)}`} there ${nightGames.length === 1 ? "is one game" : `are ${nightGames.length} games`}${nightSpecials.length ? `, and the special sweaters are ${lst(nightSpecials)}` : ", every club in its usual dark or white"}. ` : ""}Every team's sweater for every game is on its page below, updated the morning after each game day.`;

  const top = `<!-- nhl-hub-top:start -->
${answer}

${tonightBlock}

Every NHL club's 2026-27 uniform schedule, in one place, updated ${longDateYear(TODAY)}. Each team page below opens with what that team wore in its last game and what it wears next, then the full closet and all 84 games with the sweater worn and the final score. We have confirmed ${totalConfirmed} games so far, each from game photos.

**Last game day, ${longDate(lastDate)}:** ${lastGames} game${lastGames === 1 ? "" : "s"} logged. ${lastSpecials.length ? `The special looks: ${lastSpecials.join("; ")}. Everyone else wore the usual dark at home and white on the road.` : "Every club wore its usual dark at home and white on the road."}

**Special sweater nights this week:**

${week.length ? week.join("\n") : "- No special sweaters are announced for the next seven days."}

**Outdoor games:**

${outdoor.join("\n")}

Every new sweater, throwback and alternate announced so far is rounded up in [New NHL Jerseys 2026-27](/stories/new-nhl-jerseys-2026-27), and the [Hometown Remix guide](/stories/nhl-hometown-remix-2026-27) has every club's Remix dates.
<!-- nhl-hub-top:end -->`;

  // All 32 clubs as one table: home sweater, special nights on the calendar
  // (worn or announced in the game log), last sweater, next game and its sweater.
  let specTotal = 0, specLeft = 0;
  const specBy = {};
  const teamRows = Object.keys(TEAMS).filter((tri) => all[tri]).sort((a, b) => TEAMS[a].name.localeCompare(TEAMS[b].name)).map((tri) => {
    const { last, next, rows = [] } = all[tri];
    const spec = rows.filter((r) => r.special && (r.final ? r.confirmed : r.announced));
    const left = spec.filter((r) => !r.final);
    specTotal += spec.length; specLeft += left.length;
    specBy[tri] = spec.length;
    const lastTxt = last ? wornPhrase(last.sw, last.home).replace(/^the /, "") : "-";
    const nextTxt = next ? `${shortDate(next.date)} ${next.home ? "vs" : "at"} ${TEAMS[next.oppTri]?.short ?? next.oppTri}: ${wornPhrase(next.sw, next.home).replace(/^the /, "")}${next.announced ? " (announced)" : ""}` : "Season complete";
    return `| [${TEAMS[tri].name}](/stories/${TEAMS[tri].post}) | ${WORDS.teams[tri].home} | ${spec.length}${spec.length ? (left.length ? ` (${left.length} announced ahead)` : " (all worn)") : ""} | ${lastTxt} | ${nextTxt} |`;
  });
  const list = `<!-- nhl-hub-teams:start -->
Updated ${longDateYear(TODAY)}. **Special nights** counts every third jersey, Hometown Remix, throwback and outdoor game a club has worn so far (confirmed from game photos) or announced for later.

| Team (Uniform Schedule) | Home Sweater | Special Nights | Last Game | Next Game: Sweater |
|---|---|---|---|---|
${teamRows.join("\n")}
<!-- nhl-hub-teams:end -->`;

  const weekCount = week.length;
  const faq = [
    [`What jersey are NHL teams wearing tonight?`, night ? `${isTonight ? "Tonight" : `The next game day is ${longDate(night)}, and`} ${nightGames.length === 1 ? "one game is" : `${nightGames.length} games are`} on the schedule${nightSpecials.length ? `, with special sweaters for ${lst(nightSpecials.map((x) => x.replace(/ in .*$/, "")))}` : ", every club in its usual dark at home or white on the road"}. Both sweaters for every game are in the table at the top of this page.` : "The 2026-27 regular season is complete."],
    [`What special NHL jerseys are being worn this week?`, weekCount ? `Special sweaters are announced on ${weekCount} of the next seven days, listed by date at the top of this page, from Hometown Remix nights to third jerseys.` : "No special sweaters are announced for the next seven days."],
    [`How many NHL special jersey nights have been worn or announced in 2026-27?`, `${specTotal} so far across the 32 clubs, ${specLeft} of them still to come. Each club's count is in the 32-team table on this page.`],
    (() => {
      const top = Math.max(...Object.values(specBy));
      const who = Object.keys(specBy).filter((t) => specBy[t] === top).map((t) => `the ${TEAMS[t].name}`);
      return [`Which NHL team has the most special sweater nights in 2026-27?`, `${lst(who).replace(/^t/, "T")}, with ${top} worn so far or announced for later. Every club's count is in the 32-team table on this page.`];
    })(),
  ].map(([q, a]) => `**${q}**\n\n${a}`).join("\n\n");

  let s = fs.readFileSync(HUB, "utf8");
  const before = s;
  if (s.includes("<!-- nhl-hub-top:start -->")) s = s.replace(/<!-- nhl-hub-top:start -->[\s\S]*?<!-- nhl-hub-top:end -->/, () => top);
  else {
    // first run: replace the preseason intro (everything between the frontmatter and the tracker callout)
    const fmEnd = s.indexOf("\n---\n", 4) + 5;
    const cta = s.indexOf("<!-- nhl-tracker-callout -->");
    if (cta < 0) { warnings.push("hub: tracker callout marker not found, top not written"); }
    else s = s.slice(0, fmEnd) + "\n" + top + "\n\n" + s.slice(cta);
  }
  if (s.includes("<!-- nhl-hub-teams:start -->")) s = s.replace(/<!-- nhl-hub-teams:start -->[\s\S]*?<!-- nhl-hub-teams:end -->/, () => list);
  else {
    const re = /<div style="margin: 1\.5em 0 2\.5em; border: 1px solid #e3e6ec;[^\n]*All 32 clubs<\/div>\n(?:<div style="padding: 11px 18px;[^\n]*\n)+<\/div>/;
    if (re.test(s)) s = s.replace(re, () => list); else warnings.push("hub: team list not matched");
  }
  if (s.includes("<!-- nhl-hub-faq:start -->")) s = s.replace(/<!-- nhl-hub-faq:start -->[\s\S]*?<!-- nhl-hub-faq:end -->/, () => `<!-- nhl-hub-faq:start -->\n${faq}\n\n<!-- nhl-hub-faq:end -->`);
  else warnings.push("hub: nhl-hub-faq markers not found");
  s = s.replace(/^excerpt: .*$/m, () => `excerpt: ${JSON.stringify(`The NHL jersey schedule and uniform schedule for 2026-27, updated ${shortDate(TODAY)}: what every NHL team is wearing tonight, all 32 teams' sweaters for every game and this week's special nights.`)}`);
  if (s !== before) {
    s = s.replace(/^updatedDate:\s*['"]?\d{4}-\d{2}-\d{2}['"]?\s*$/m, `updatedDate: "${TODAY}"`);
    if (!dry) fs.writeFileSync(HUB, s);
    return true;
  }
  return false;
}

// ---------- run ----------
const all = {};
let changed = 0;
for (const tri of Object.keys(TEAMS)) {
  if (!WORDS.teams[tri]) { warnings.push(`${tri}: missing from the words file`); continue; }
  await new Promise((r) => setTimeout(r, 300)); // the NHL API 429s on bursts
  const rows = season(tri, await clubSchedule(tri));
  const out = teamTop(tri, rows);
  all[tri] = { ...out, rows };
  if (dry) { if (tri === "BOS") console.log(out.block + "\n\nTONIGHT: " + out.tonight + "\n\nLAST: " + out.lastAns + "\n\nBOTTOM: " + out.bottom); continue; }
  const path = `content/posts/${TEAMS[tri].post}.md`;
  if (!fs.existsSync(path)) { warnings.push(`${tri}: no post at ${path}`); continue; }
  if (hubOnly) continue;
  if (applyTeam(path, tri, out)) { changed++; console.log(`✓ ${TEAMS[tri].short}`); } else console.log(`· ${TEAMS[tri].short}: unchanged`);
}
if (hub(all)) console.log(dry ? "hub would change" : "✓ hub"); else console.log("· hub: unchanged");
console.log(hubOnly ? "team posts skipped (--hub-only)" : `${changed}/32 team tops updated (updatedDate ${TODAY})`);
if (warnings.length) { console.error("\n=== NEEDS ATTENTION ==="); for (const w of warnings) console.error("  " + w); }
