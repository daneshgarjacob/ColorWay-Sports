#!/usr/bin/env node
// Writes the men's college basketball uniform schedule posts (2026-27)
// from scripts/data/cbb-uniform-schedule-2026-27.json. Never hand-edit the
// posts: every word on them comes from the data file and this script, and the
// next run overwrites the whole file.
//
//   node scripts/gen-cbb-uniform-schedules.mjs           # write every post
//   node scripts/gen-cbb-uniform-schedules.mjs --fetch   # first pull finals, tip times
//                                                        # and TV from ESPN into the data
//   node scripts/gen-cbb-uniform-schedules.mjs --fetch --only=houston,ucla
//                                                        # fetch just those team keys
//
// Per-team optional fields: `published` (first publish date, default 2026-11-29),
// `updated` (overrides the top-level `updated` for that page), `footballSlug`
// (omit for schools with no football schedule post), `closetSeenOnly: true`
// (the school has not posted its full set, so the closet lists only what has
// been seen in games), `embeds` ([{ tweet, credit }], verified tweet URLs only).
// A game ESPN marks canceled gets `canceled: true` from --fetch and is left off the page.
//
// ─── NIGHTLY RUNBOOK (about 4-6 games a night, 20-30 minutes) ────────────────
// 1. `node scripts/gen-cbb-uniform-schedules.mjs --fetch`
//    Pulls each team's ESPN schedule into the data file: final scores, new tip
//    times and TV. It never touches `worn` or `source`. It prints every played
//    game that still has no `worn`: that is tonight's to-do list.
// 2. For each game on that list, look at the photos:
//    - ESPN game summary stills: site.api.espn.com/apis/site/v2/sports/
//      basketball/mens-college-basketball/summary?event=<espnId> → videos[].thumbnail
//    - or the school's recap photo (goduke.com, ukathletics.com, goheels.com,
//      uconnhuskies.com, utsports.com, umterps.com, iuhoosiers.com,
//      arkansasrazorbacks.com, gocards.com: the og:image on the recap story),
//    - or the team's own X / Instagram post from that game.
//    White vs cream vs gray is the classic trap (Duke's gray Coach K jersey,
//    Kansas's cream 1952 throwback, Tennessee's cream Vols): zoom in before
//    you write "white".
// 3. In the data file, on that game: set `worn` to a closet id for that team
//    (e.g. "white", "royal", "blueprint"), `source` to how you saw it (e.g.
//    "ESPN game highlights and goduke.com game photo"), and optionally
//    `opponentWore` ("Illinois wore orange") and `wornDetail` (a variation,
//    e.g. "a white version with black numbers"). A brand-new uniform goes into
//    that team's `closet` first. If you cannot see it, leave `worn: null`: the
//    page says "Not confirmed" honestly.
// 4. A school announcing a special date: add it to that team's `specials`
//    with `date`, `uniform`, `label`, `sourceLabel`, `sourceUrl` (the school's
//    own post). Use `tweet` only for a real tweet URL that resolves at
//    https://cdn.syndication.twimg.com/tweet-result?id=<id>&token=a. Leave
//    `expectedOnly: true` on dates we have not seen the school post.
// 5. Set the top-level `updated` to today's date (YYYY-MM-DD) and run
//    `node scripts/gen-cbb-uniform-schedules.mjs`. Re-running without data
//    changes produces no diff.
// ─────────────────────────────────────────────────────────────────────────────
//
// Calls: a game the school itself announced reads "Confirmed". Every other
// future game reads "Expected", from the pattern: the home white at home, the
// road color away, and at neutral sites the white when ESPN lists the team as
// the home side, the road color when it lists them as visitors. Played games
// show what was actually worn, from photos, or "Not confirmed".

import fs from "node:fs";

const DATA = "scripts/data/cbb-uniform-schedule-2026-27.json";
const POSTS = "content/posts";
const HUB = { slug: "college-basketball-uniforms-2026-27", label: "College Basketball Uniforms 2026-27, Ranked" };

const data = JSON.parse(fs.readFileSync(DATA, "utf8"));

/* ------------------------------------------------------------- --fetch -- */

async function fetchSchedules() {
  const onlyArg = process.argv.find((a) => a.startsWith("--only="));
  const only = onlyArg ? onlyArg.slice(7).split(",") : null;
  for (const t of Object.values(data.teams)) {
    if (only && !only.includes(t.key)) continue;
    const url = `https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/teams/${t.espnId}/schedule`;
    const res = await fetch(url);
    if (!res.ok) { console.error(`✗ ${t.key}: ESPN ${res.status}`); process.exitCode = 1; continue; }
    const events = (await res.json()).events ?? [];
    const tid = String(t.espnId);
    for (const e of events) {
      const c = e.competitions[0];
      const me = c.competitors.find((x) => x.id === tid);
      const op = c.competitors.find((x) => x.id !== tid);
      if (!me || !op) continue;
      const at = new Date(e.date);
      const date = at.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
      const time = c.timeValid === false ? null
        : at.toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" });
      const tv = (c.broadcasts ?? []).map((b) => b.media?.shortName).filter((x) => x && x !== "ERADM").slice(0, 2).join(" / ") || null;
      let g = t.games.find((x) => x.espnId === e.id);
      if (!g) {
        g = { espnId: e.id, date, worn: null };
        t.games.push(g);
        console.log(`+ ${t.key}: new game ${date} vs ${op.team.location}`);
      }
      Object.assign(g, {
        date, time, opponent: op.team.location,
        site: c.neutralSite ? "neutral" : me.homeAway,
        venue: c.venue?.fullName ?? g.venue,
        tv: tv ?? g.tv ?? null,
      });
      if (c.neutralSite) g.designated = me.homeAway; else delete g.designated;
      const addr = c.venue?.address;
      if (!g.city && addr?.city) g.city = addr.state ? `${addr.city}, ${addr.state}` : addr.city;
      if (c.status?.type?.name === "STATUS_CANCELED") g.canceled = true; else delete g.canceled;
      if (c.status?.type?.completed) {
        const score = (x) => Number(x.score?.displayValue ?? x.score?.value ?? x.score);
        g.final = { us: score(me), them: score(op) };
      }
    }
    t.games.sort((a, b) => a.date.localeCompare(b.date));
    const todo = t.games.filter((g) => g.final && !g.worn && !g.canceled);
    for (const g of todo) console.log(`  to log: ${t.key} ${g.date} vs ${g.opponent} (event ${g.espnId})`);
  }
  // Key order is stable, so an unchanged schedule writes an identical file.
  fs.writeFileSync(DATA, JSON.stringify(data, null, 2) + "\n");
}

/* ------------------------------------------------------------- helpers -- */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const parts = (iso) => { const [y, m, d] = iso.split("-").map(Number); return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
const longDate = (iso) => { const p = parts(iso); return `${DOW[p.dow]}, ${MONTHS[p.m - 1]} ${p.d}`; };
const monthDay = (iso) => { const p = parts(iso); return `${MONTHS[p.m - 1]} ${p.d}`; };
const shortDate = (iso) => { const p = parts(iso); return `${DOW[p.dow].slice(0, 3)}, ${MON[p.m - 1]} ${p.d}`; };
const tipTime = (t) => {
  if (!t) return null;
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(t);
  if (!m) return t;
  if (m[1] === "12" && m[2] === "00" && m[3] === "PM") return "noon";
  return `${m[1]}${m[2] === "00" ? "" : `:${m[2]}`} ${m[3] === "AM" ? "a.m." : "p.m."}`;
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${NUM[n] ?? n} times`);
const listJoin = (a) => (a.length <= 1 ? a.join("") : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);

function slugOf(t) { return `${t.slugSchool ?? t.key}-basketball-uniform-schedule-2026-27`; }
function closetById(t, id) { return t.closet.find((c) => c.id === id); }

/** The pre-game call for a game: { id, status: "Confirmed" | "Expected", why }. */
function callFor(t, g) {
  const sp = t.specials.find((s) => s.date === g.date);
  if (sp && !sp.expectedOnly) return { id: sp.uniform, status: "Confirmed", why: sp.sourceLabel };
  if (sp) return { id: sp.uniform, status: "Expected", why: "on one of its throwback dates" };
  if (g.site === "home") return { id: t.home, status: "Expected", why: "its usual home look" };
  if (g.site === "away") return { id: t.road, status: "Expected", why: "its usual road look" };
  return g.designated === "home"
    ? { id: t.home, status: "Expected", why: "as the listed home team at a neutral site" }
    : { id: t.road, status: "Expected", why: "as the listed visitor at a neutral site" };
}

const vsAt = (g) => (g.site === "away" ? "at" : "vs.");
const siteWords = (g) => (g.site === "home" ? "Home" : g.site === "away" ? "Away" : `Neutral${g.city ? `: ${g.city.replace(/, [A-Z]{2}$/, "")}` : ""}`);
const scoreWords = (g) => `${Math.max(g.final.us, g.final.them)}-${Math.min(g.final.us, g.final.them)}`;
// "an 87-75 win" but "a 74-63 loss" (eighty-, eleven- and eighteen- take "an").
const aScore = (g) => `${/^(8\d|1[18])-/.test(scoreWords(g)) ? "an" : "a"} ${scoreWords(g)}`;
const resultWords = (g) => `${g.final.us > g.final.them ? "W" : "L"} ${g.final.us}-${g.final.them}`;
const lookWords = (t, id) => closetById(t, id)?.short ?? id;

/* -------------------------------------------------------------- blocks -- */

function chip(c, size = 18) {
  return `<span style="display: inline-block; width: ${size}px; height: ${size}px; border-radius: 4px; background: ${c}; border: 1px solid #cfd5de; vertical-align: middle;"></span>`;
}

function closetGrid(t) {
  const tiles = t.closet.map((c) => {
    const worn = t.games.filter((g) => g.worn === c.id).length;
    return `  <div style="background: #ffffff; border: 1px solid #dfe3ea; border-radius: 12px; padding: 14px;"><div style="display: flex; gap: 6px; align-items: center; margin-bottom: 8px;">${chip(c.jersey, 22)}${chip(c.trim)}${chip(c.text)}</div><div style="font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #14284b;">${esc(c.name)}</div><div style="font-size: 0.88em; line-height: 1.5; margin-top: 6px; color: #333;">${esc(c.desc)}</div><div style="font-size: 0.75em; font-weight: 700; color: #5b6474; margin-top: 8px;">${worn === 0 ? "Not worn yet this season" : `Worn ${times(worn)} so far`}</div></div>`;
  });
  return `<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin: 1.5em 0;">\n${tiles.join("\n")}\n</div>`;
}

function countTiles(t) {
  const played = t.games.filter((g) => g.final);
  const tiles = t.closet.map((c) => {
    const gs = played.filter((g) => g.worn === c.id);
    const n = gs.length;
    const w = gs.filter((g) => g.final.us > g.final.them).length;
    const rec = n ? `<div style="font-size: 0.75em; font-weight: 700; margin-top: 4px; opacity: 0.85;">${w}-${n - w}</div>` : "";
    return `<div style="background: ${c.jersey}; color: ${c.text}; border: 1px solid #dfe3ea; border-radius: 10px; padding: 12px 10px; text-align: center;"><div style="font-size: 1.6em; font-weight: 800; line-height: 1;">${n}</div><div style="font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; margin-top: 6px;">${esc(c.short)}</div>${rec}</div>`;
  });
  const unconfirmed = played.filter((g) => !g.worn).length;
  if (unconfirmed) tiles.push(`<div style="background: #f7f8fa; color: #8892a0; border: 1px dashed #cfd5de; border-radius: 10px; padding: 12px 10px; text-align: center;"><div style="font-size: 1.6em; font-weight: 800; line-height: 1;">${unconfirmed}</div><div style="font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; margin-top: 6px;">Not confirmed</div></div>`);
  return `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; margin: 1.5em 0;">${tiles.join("")}</div>`;
}

function gameTable(t) {
  const th = (s, align = "left") => `<th style="text-align: ${align}; padding: 8px 6px; font-size: 0.72em; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #5b6474; border-bottom: 2px solid #e3e7ec;">${s}</th>`;
  const td = (s, extra = "") => `<td style="padding: 8px 6px; border-bottom: 1px solid #eef0f4; vertical-align: top;${extra}">${s}</td>`;
  const rows = t.games.map((g) => {
    const call = callFor(t, g);
    const callColor = call.status === "Confirmed" ? "#2f6bed" : "#8892a0";
    const callCell = `<span style="font-weight: 700; color: #14284b;">${esc(lookWords(t, call.id))}</span><br><span style="font-size: 0.85em; font-weight: 700; color: ${callColor};">${call.status}</span>`;
    let worn = `<span style="color: #8892a0;">&mdash;</span>`;
    if (g.final && g.worn) {
      const changed = g.worn !== call.id;
      worn = `<span style="font-weight: 800; color: ${changed ? "#c8102e" : "#1a8f4c"};">${esc(lookWords(t, g.worn))}</span>${g.wornDetail ? `<br><span style="font-size: 0.85em; color: #5b6474;">${esc(g.wornDetail)}</span>` : ""}`;
    } else if (g.final) {
      worn = `<span style="font-weight: 700; color: #8892a0;">Not confirmed</span>`;
    }
    const when = g.final ? "" : `<br><span style="font-size: 0.85em; color: #8892a0;">${tipTime(g.time) ?? "Time TBA"}${g.tv ? ` · ${esc(g.tv)}` : ""}</span>`;
    return `<tr>${td(`<span style="font-weight: 700; color: #5b6474; white-space: nowrap;">${shortDate(g.date)}</span>`)}${td(`<span style="font-weight: 700; color: #14284b;">${vsAt(g)} ${esc(g.opponent)}</span>${when}`)}${td(esc(siteWords(g)), " color: #5b6474;")}${td(callCell)}${td(worn)}${td(g.final ? `<span style="font-weight: 700; white-space: nowrap;">${resultWords(g)}</span>` : "", " white-space: nowrap;")}</tr>`;
  });
  return `<div style="margin: 1.5em 0; overflow-x: auto; border: 1px solid #e3e7ec; border-radius: 14px; padding: 6px 10px;"><table style="width: 100%; border-collapse: collapse; font-size: 0.85em; min-width: 560px;"><thead><tr>${th("Date")}${th("Opponent")}${th("Site")}${th("Call")}${th("Worn")}${th("Final")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
}

function tweetEmbed(url, credit) {
  const handle = credit.replace(/^@/, "");
  return `<div style="display: flex; justify-content: center; margin: 1.5em 0 2em;">
<blockquote class="twitter-tweet" data-dnt="true"><a href="${url}"></a></blockquote>
</div>

<p style="text-align: center; font-size: 0.75em; color: #999; margin: -1em 0 2em;">Via <a href="https://x.com/${handle}" target="_blank" rel="noopener">${credit}</a></p>`;
}

function crossLinks(t) {
  const link = (href, label) => `<a href="${href}" style="display: block; padding: 9px 0; border-bottom: 1px solid #e3e7ec; color: #14284b; font-weight: 700; text-decoration: none;">${esc(label)}</a>`;
  const others = Object.values(data.teams).filter((o) => o.key !== t.key)
    .sort((a, b) => a.school.localeCompare(b.school))
    .map((o) => link(`/stories/${slugOf(o)}`, `${o.school} Basketball Uniform Schedule 2026-27`));
  return `<div data-cbb-crosslinks style="margin: 2.25em 0; padding: 1.35em 1.5em; background: #f6f7f9; border: 1px solid #e3e7ec; border-radius: 12px;"><p style="font-size: 0.7em; font-weight: 800; letter-spacing: 2.2px; text-transform: uppercase; color: #5f7085; margin: 0 0 0.35em;">More 2026-27 college basketball uniform schedules</p><p style="font-size: 0.9em; color: #5f7085; margin: 0 0 0.9em; line-height: 1.5;">What the other programs wear, game by game.</p>${others.join("")}${link(`/stories/${HUB.slug}`, HUB.label)}</div>`;
}

/* ---------------------------------------------------------------- post -- */

function buildPost(team) {
  // A canceled game stays in the data (so --fetch does not re-add it) but is left off the page.
  const t = { ...team, games: team.games.filter((g) => !g.canceled) };
  const today = t.updated ?? data.updated;
  const played = t.games.filter((g) => g.final);
  const last = played.at(-1);
  const next = t.games.find((g) => !g.final && g.date >= today);
  const wins = played.filter((g) => g.final.us > g.final.them).length;
  const S = t.school;
  // "St. John's last game", not "St. John's's".
  const SP = /'s$/.test(S) ? S : `${S}'s`;

  // Season counts, most worn first.
  const counts = t.closet.map((c) => ({ c, n: played.filter((g) => g.worn === c.id).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const confirmedN = played.filter((g) => g.worn).length;
  const unconfirmedN = played.length - confirmedN;

  const lastLine = (() => {
    if (!last) return `${S} has not played yet.`;
    const res = `${aScore(last)} ${last.final.us > last.final.them ? "win over" : "loss to"} ${last.opponent} on ${longDate(last.date)}`;
    if (!last.worn) return `${SP} last game was ${res}; the uniform is not confirmed yet.`;
    const c = closetById(t, last.worn);
    return `${S} wore the ${lowerFirst(c.short)} ${c.short.toLowerCase().includes("jersey") ? "" : "uniform "}in its last game, ${res}.`.replace(/ {2,}/g, " ");
  })();
  const nextLine = (() => {
    if (!next) return "The regular season is over; postseason games are added as they are set.";
    const call = callFor(t, next);
    const c = closetById(t, call.id);
    const tip = tipTime(next.time);
    const when = `${tip ? `${tip} Eastern` : "time to be announced"}${next.tv ? ` on ${next.tv}` : ""}`;
    const verb = call.status === "Confirmed" ? `${S} wears the ${lowerFirst(c.short)} uniform, confirmed by the school` : `${S} is expected in ${lowerFirst(c.short)}, ${call.why}`;
    return `Next is ${longDate(next.date)} ${vsAt(next)} ${next.opponent}, ${when}, and ${verb}.`;
  })();

  const countSentence = counts.length
    ? `**Season so far:** ${played.length} games, ${wins}-${played.length - wins}. ${S} has worn ${listJoin(counts.map((x) => `the ${lowerFirst(x.c.short)} ${times(x.n)}`))}${unconfirmedN ? `, with ${unconfirmedN} game${unconfirmedN === 1 ? "" : "s"} not confirmed yet` : ""}. Every game is confirmed from game photos or the team's own posts before it is marked worn.`
    : "";

  // Special dates, played and upcoming, plus undated specials.
  const dated = t.specials.filter((s) => s.date).sort((a, b) => a.date.localeCompare(b.date));
  const specialLines = dated.map((s) => {
    const g = t.games.find((x) => x.date === s.date);
    const c = closetById(t, s.uniform);
    const opp = g ? `${vsAt(g)} ${g.opponent}` : "";
    if (g?.final) {
      const wornIt = g.worn === s.uniform;
      return `- **${longDate(s.date)} ${opp}:** ${wornIt ? "worn" : g.worn ? `scheduled, ${S} wore the ${lowerFirst(lookWords(t, g.worn))} instead` : "scheduled; not confirmed from photos yet"}${wornIt ? `, the ${lowerFirst(c.short)} (${resultWords(g)})` : ""}. Source: [${s.sourceLabel ?? "game photos"}](${s.sourceUrl ?? "#"}).`;
    }
    const status = s.expectedOnly ? "Expected" : "Confirmed";
    const tip = g ? tipTime(g.time) : null;
    return `- **${longDate(s.date)} ${opp}:** ${c.short}. ${status}${s.expectedOnly ? `: the throwback is a three-game home set and our earlier reporting has this date, but we have not seen ${S} post it yet` : ` by [${s.sourceLabel}](${s.sourceUrl})`}.${g ? ` ${tip ? `${tip === "noon" ? "Noon" : tip} Eastern` : "Time to be announced"}${g.tv ? ` on ${g.tv}` : ""}.` : ""}`;
  });
  for (const s of t.specials.filter((x) => !x.date)) {
    const c = closetById(t, s.uniform);
    const n = played.filter((g) => g.worn === s.uniform).length;
    specialLines.push(`- **${c.short}:** ${s.label}. ${n ? `Worn ${times(n)} so far.` : "Not worn yet this season."} Source: [${s.sourceLabel}](${s.sourceUrl}).`);
  }
  const blackWorn = played.filter((g) => g.worn === "black");
  const otherAlts = played.filter((g) => g.worn && ![t.home, t.road].includes(g.worn) && !t.specials.some((s) => s.uniform === g.worn));
  for (const g of otherAlts.filter((x, i, a) => a.findIndex((y) => y.worn === x.worn) === i)) {
    const list = otherAlts.filter((x) => x.worn === g.worn).map((x) => `${monthDay(x.date)} ${vsAt(x)} ${x.opponent}`);
    specialLines.push(`- **${lookWords(t, g.worn)}:** worn ${list.length === 1 ? "once" : times(list.length)}, ${listJoin(list)}. ${S} has not announced future dates for it.`);
  }
  const tweets = [];
  const seenTweet = new Set();
  for (const s of [...t.specials, ...(t.embeds ?? [])]) if (s.tweet && !seenTweet.has(s.tweet)) { seenTweet.add(s.tweet); tweets.push(tweetEmbed(s.tweet, s.credit)); }

  // FAQ.
  const faq = [];
  const q = (question, answer) => faq.push(`**${question}**\n\n${answer}`);
  q(`What is ${S} wearing tonight?`, next
    ? `${SP} next game is ${longDate(next.date)} ${vsAt(next)} ${next.opponent}${next.time ? ` at ${tipTime(next.time)} Eastern` : ""}${next.tv ? ` on ${next.tv}` : ""}. ${callFor(t, next).status === "Confirmed" ? `${S} has confirmed the ${lowerFirst(lookWords(t, callFor(t, next).id))} uniform.` : `${S} is expected in ${lowerFirst(lookWords(t, callFor(t, next).id))}, ${callFor(t, next).why}. ${S} does not post its uniform ahead of most games, so we confirm it from game photos after the game and update the table.`}`
    : `${SP} regular season is over.`);
  if (last) q(`What did ${S} wear in its last game?`, last.worn
    ? `The ${lowerFirst(lookWords(t, last.worn))} uniform${last.wornDetail ? ` (${last.wornDetail})` : ""}, ${longDate(last.date)} ${vsAt(last)} ${last.opponent}, ${aScore(last)} ${last.final.us > last.final.them ? "win" : "loss"}. ${last.opponentWore ? `${last.opponentWore}. ` : ""}Source: ${last.source}.`
    : `It is not confirmed yet. We mark a game worn only after seeing it in game photos or the team's own posts.`);
  q(`What are ${SP} basketball uniforms for 2026-27?`, t.closetSeenOnly
    ? `${S} has worn ${t.closet.length === 1 ? "one uniform" : `${NUM[t.closet.length]} different uniforms`} in games so far this season: ${listJoin(t.closet.map((c) => lowerFirst(c.short)))}. ${t.brand} makes them. ${S} has not posted its full 2026-27 set, so the closet above lists only what we have seen on the court, described by color, and grows as new looks appear.`
    : `${S} has ${NUM[t.closet.length]} uniforms this season: ${listJoin(t.closet.map((c) => lowerFirst(c.short)))}. ${t.brand} makes them. Each one is described by color in the closet section above.`);
  const black = t.closet.find((c) => c.id === "black");
  q(`Does ${S} have a black uniform?`, black
    ? `Yes. ${black.desc} ${blackWorn.length ? `${S} has worn it ${times(blackWorn.length)} this season: ${listJoin(blackWorn.map((g) => `${monthDay(g.date)} ${vsAt(g)} ${g.opponent}`))}.` : "It has not been worn yet this season."} ${S} has not announced future black dates.`
    : t.key === "tennessee"
      ? `Tennessee has not shown one. A black adidas alternate has been reported, but Tennessee's own accounts have not posted it, and Tennessee has not worn black through ${monthDay(last.date)}. Tennessee's old Nike set had an all-black "Dark Mode" alternate, first worn in December 2024.`
      : t.closetSeenOnly
        ? `Not so far. ${S} has not worn a black uniform in a game this season; it has worn ${listJoin(t.closet.map((c) => lowerFirst(c.short)))}. If a black jersey appears, it goes in the closet above.`
        : `Not this season so far. ${S} has not worn or announced a black uniform for 2026-27; the closet is ${listJoin(t.closet.map((c) => lowerFirst(c.short)))}.`);
  for (const c of t.closet.filter((x) => x.special)) {
    const ds = t.specials.filter((s) => s.uniform === c.id && s.date);
    const worn = played.filter((g) => g.worn === c.id);
    const future = ds.filter((s) => s.date >= today && !t.games.find((g) => g.date === s.date)?.final);
    let a;
    if (ds.length) {
      a = `${worn.length ? `${S} has worn it ${times(worn.length)}: ${listJoin(worn.map((g) => `${monthDay(g.date)} ${vsAt(g)} ${g.opponent}`))}. ` : ""}${future.length ? `Still to come: ${listJoin(future.map((s) => { const g = t.games.find((x) => x.date === s.date); return `${longDate(s.date)} ${g ? `${vsAt(g)} ${g.opponent}` : ""}`.trim(); }))}${future.some((s) => s.expectedOnly) ? " (expected; we have not seen the school post these dates)" : ""}.` : "No more dates have been announced."} Source: ${ds[0].sourceLabel ? `[${ds[0].sourceLabel}](${ds[0].sourceUrl})` : "the school"}.`;
    } else {
      a = `${S} has not said which games. ${worn.length ? `It has been worn ${times(worn.length)}.` : "It had not been worn through the last game on this page."} We add the dates as soon as ${S} posts them.`;
    }
    q(`When does ${S} wear the ${c.name.replace(/ Home$/, "")} uniform?`, a);
  }
  const homeG = played.filter((g) => g.site === "home");
  const roadG = played.filter((g) => g.site !== "home");
  const tally = (gs) => { const m = {}; for (const g of gs) if (g.worn) m[g.worn] = (m[g.worn] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${lowerFirst(lookWords(t, id))} ${times(n)}`); };
  q(`What does ${S} wear at home and on the road?`, `At home ${S} wears ${lowerFirst(lookWords(t, t.home))} as a rule${homeG.length ? ` (so far: ${listJoin(tally(homeG))})` : ""}. Away it is usually ${lowerFirst(lookWords(t, t.road))}, and at neutral sites it depends on whether ${S} is listed as the home team${roadG.length ? ` (so far, away and neutral: ${listJoin(tally(roadG))})` : ""}. College teams can wear any uniform on any night, so we label future games Expected until the school posts the look or we see it.`);
  q(`Does ${S} have a new uniform this season?`, t.newThisSeason);
  q(`Who makes ${SP} basketball uniforms?`, `${t.brand}.${t.key === "tennessee" ? " Tennessee switched from Nike to adidas on July 1, 2026." : ""}`);
  q(`How many times has ${S} worn each uniform this season?`, counts.length ? `Through ${monthDay(last.date)}: ${listJoin(counts.map((x) => `${lowerFirst(x.c.short)} ${x.n}`))}.` : "No games played yet.");
  const recOf = (id) => { const gs = played.filter((g) => g.worn === id); const w = gs.filter((g) => g.final.us > g.final.them).length; return `${w}-${gs.length - w}`; };
  if (counts.length) q(`What is ${SP} record in each uniform?`, `Through ${monthDay(last.date)}: ${listJoin(counts.map((x) => `${recOf(x.c.id)} in ${lowerFirst(x.c.short)}`))}${unconfirmedN ? `, plus ${unconfirmedN} game${unconfirmedN === 1 ? "" : "s"} where the uniform is not confirmed` : ""}. Records count only games where we confirmed the uniform from photos.`);
  if (next) q(`What time is the next ${S} game, and what channel is it on?`, `${longDate(next.date)} ${vsAt(next)} ${next.opponent}${next.venue ? ` at ${next.venue}` : ""}, ${next.time ? `${tipTime(next.time)} Eastern` : "time to be announced"}${next.tv ? ` on ${next.tv}` : ""}. Every tip time and channel is in the table above.`);

  // Related links.
  const more = [
    ...t.related.map(([slug, label]) => `- [${label}](/stories/${slug})`),
    `- [${HUB.label}](/stories/${HUB.slug})`,
    ...(t.footballSlug ? [`- [${S} Football 2026 Uniform Schedule](/stories/${t.footballSlug})`] : []),
  ];

  const bottom = `${S} has worn ${counts.length === 1 ? "one uniform" : `${counts.length} different uniforms`} in ${played.length} games.${counts[0] ? ` The ${lowerFirst(counts[0].c.short)} leads with ${counts[0].n}.` : ""} ${dated.some((s) => s.date >= today && !s.expectedOnly) ? `The next confirmed special is ${(() => { const s = dated.find((x) => x.date >= today && !x.expectedOnly); const g = t.games.find((x) => x.date === s.date); return `the ${lowerFirst(lookWords(t, s.uniform))} on ${longDate(s.date)}${g ? ` ${vsAt(g)} ${g.opponent}` : ""}`; })()}.` : `${S} has no confirmed special dates left on the schedule yet.`} The table is updated the morning after every game, from game photos.`;

  const title = `${S} Basketball Uniform Schedule 2026-27: What The ${t.short} Wear Every Game`;
  const specialNames = t.closet.filter((c) => c.special).map((c) => c.name);
  const excerpt = `${S} basketball uniform schedule for 2026-27: what the ${t.short} wore in every game so far, what they are expected to wear next${specialNames.length ? `, the ${listJoin(specialNames)} dates` : ""} and every jersey in the closet, described by color.`;
  const gradient = `linear-gradient(135deg, ${t.primary} 0%, ${t.secondary} 130%)`;

  return `---
title: "${title}"
author: "colorway-sports-staff"
category: "College"
date: "${t.published ?? "2026-11-29"}"
updatedDate: "${today}"
excerpt: "${excerpt.replace(/"/g, '\\"')}"
gradient: "${gradient}"
cardStyle: words
kicker: Uniform Schedule
logoSrc: "/logos/leagues/college-basketball.svg"
logoSrc2: "${t.logo}"
league: "cbb"
teams: ["${t.tag}", "${t.conf}"]
resurfaceOnUpdate: true
---

<!-- Generated by scripts/gen-cbb-uniform-schedules.mjs from scripts/data/cbb-uniform-schedule-2026-27.json. Do not edit by hand. -->

**Updated ${longDate(today)}.** ${lastLine} ${nextLine}

This is the ${S} men's basketball uniform schedule for 2026-27: every game, the uniform worn, the call for every game still to come and ${t.closetSeenOnly ? "every uniform seen so far" : "the full closet"}. Played games are confirmed from game photos and the team's own posts. Future games read Expected until ${S} posts the look.

${countSentence}

## ${S} Special Uniform Dates for 2026-27

${specialLines.length ? specialLines.join("\n") : `${S} has not announced a special uniform date for 2026-27. Every ${unconfirmedN ? "confirmed " : ""}game so far has been in ${[...new Set(played.filter((g) => g.worn).map((g) => lowerFirst(lookWords(t, g.worn))))].join(" or ")}. We add special nights here as soon as the school posts them.`}

${tweets.join("\n\n")}

## The ${S} Uniform Closet for 2026-27

${closetGrid(t)}

The swatches show the jersey color, the trim and the lettering. ${t.brand} makes ${SP} uniforms.${t.closetSeenOnly ? ` ${S} has not posted its full 2026-27 uniform set, so this closet holds only the uniforms we have seen in games this season.` : ""}

## How Many Times ${S} Has Worn Each Uniform

${countTiles(t)}

## The ${S} Game-by-Game Uniform Schedule

${gameTable(t)}

**How to read it:** the Call column is the look for each game before tip-off. Confirmed means ${S} itself announced it. Expected comes from ${SP} pattern: ${lowerFirst(lookWords(t, t.home))} at home, ${lowerFirst(lookWords(t, t.road))} on the road, and at neutral sites the ${lowerFirst(lookWords(t, t.home))} when ${S} is listed as the home team. Worn is what ${S} actually wore, in green when it matched the call and in red when it did not. Tip times are Eastern.

## More ${S} Coverage

${more.join("\n")}

## Frequently Asked Questions

${faq.join("\n\n")}

## The Bottom Line

${bottom}

${crossLinks(t)}
`.replace(/\n{3,}/g, "\n\n");
}

/* ---------------------------------------------------------------- main -- */

if (process.argv.includes("--fetch")) await fetchSchedules();

let changed = 0;
for (const t of Object.values(data.teams)) {
  const path = `${POSTS}/${slugOf(t)}.md`;
  const text = buildPost(t);
  const before = fs.existsSync(path) ? fs.readFileSync(path, "utf8") : null;
  if (before === text) continue;
  fs.writeFileSync(path, text);
  changed++;
  const played = t.games.filter((g) => g.final);
  console.log(`✓ ${slugOf(t)}: ${t.games.length} games, ${played.length} played, ${played.filter((g) => g.worn).length} confirmed`);
}
console.log(`${changed}/${Object.keys(data.teams).length} posts written`);
