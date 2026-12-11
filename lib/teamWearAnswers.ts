// Question-and-answer copy for the live "what are they wearing" boxes on team
// schedule posts, for NFL, MLB and college football.
//
// Researched 2026-09-14 (Google autocomplete + Search Console): people almost
// never search the past tense. Google folds "what were the Chargers wearing"
// into "what are the Chargers wearing today / tonight / tomorrow / this week",
// and the other real phrasings are "what jerseys / uniforms / color". So each
// box answers a handful of those DISTINCT intents with real data, rather than
// piling up near-identical questions.
//
// Every answer here is shown on screen AND declared as FAQ schema, from the
// same objects, so the two can never drift.

import type { NflTeamEntry } from "./nflTrackerTeamIndex";
import { nflComboSentence, type NflLatest } from "./nflTeamLatest";
import { mlbEtTodayLong } from "./mlbConfirmed";
import { nflGameDayPassed, nflKickoffDay } from "./nflGridGameDays";

export type WearAnswer = { q: string; a: string };

export type WearHeadline = {
  /** The box's H2, phrased as the search. */
  question: string;
  /** "Powder Blue · Gold Pants" */
  uniform: string;
  confirmed: boolean;
  /** "Week 2 · Sun, Sep 20 · vs Raiders" */
  detail: string;
  /** The jersey's own colors (NBA): shows the uniform as a chip in them. */
  swatch?: { bg: string; fg: string };
  /** Photo of this week's jersey (NFL). */
  img?: string;
  imgAlt?: string;
  /** The opponent as the schedule writes it ("Bears", "Nebraska"), for the Next Opponent link. */
  opponent?: string;
};

const DAY = 86400000;

/** Today's calendar date in Los Angeles, as a UTC-midnight timestamp. */
function todayPacific(now: Date): number {
  const [y, m, d] = now
    .toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" })
    .split("-")
    .map(Number);
  return Date.UTC(y, m - 1, d);
}

export const clean = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&middot;/g, "·")
    .replace(/&#9733;|&starf;|&#x2605;/gi, "★")
    .replace(/&amp;|&#x26;|&#38;/gi, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/* ------------------------------------------------------------------ NFL -- */

// 2026 Week 1 opens Thursday, September 10. A game week runs Tuesday to
// Monday, so from Tuesday on "this week" means the next slate.
const NFL_WEEK_ONE_TUESDAY = Date.UTC(2026, 8, 8);

export function nflCurrentWeek(now: Date): number {
  const w = Math.floor((todayPacific(now) - NFL_WEEK_ONE_TUESDAY) / (7 * DAY)) + 1;
  return Math.max(1, w);
}

// Grid labels mix the jersey with game context ("1933 Throwback · SNF",
// "White · TNF"); the window or venue tag is a game note, not part of the
// uniform's name, so it stays out of the box and the FAQ answers. Same tag
// list as the week board (lib/nflWeekSlate.ts).
const NFL_WINDOW_TAG = /^(TNF|SNF|MNF|Wed(nesday)?|Thu(rsday)?|Sat(urday)?|Christmas|Thanksgiving|Black Friday|Netflix|London|Dublin|Paris|Madrid|Munich|Berlin|Melbourne|Rio|São Paulo|Sao Paulo|Mexico City|Toronto)$/i;

// Other game notes some grid cells carry after the uniform: the opponent's
// look ("MIA in White"), a final score ("W 41-10"), or the word "Road".
const NFL_GAME_NOTE = /^([A-Z]{2,4} in .+|[WLT] \d+-\d+|Road|Home)$/;

/** "1933 Throwback · SNF" -> "1933 Throwback"; "Navy · MIA in White" -> "Navy"; "White · Gold Pants" is kept whole. */
export function nflUniformName(label: string): string {
  const parts = label.split(/\s*·\s*/).filter(Boolean);
  return parts.filter((p) => !NFL_WINDOW_TAG.test(p) && !NFL_GAME_NOTE.test(p)).join(" · ") || label;
}

/** The opponent's look when the grid cell notes it: "Navy · MIA in White" -> "White". */
export function nflOpponentNote(label: string): string | null {
  for (const p of label.split(/\s*·\s*/)) {
    const m = /^[A-Z]{2,4} in (.+)$/.exec(p);
    if (m) return m[1];
  }
  return null;
}

// Color words and generic look words read in lower case mid-sentence ("their
// navy uniform", "their throwback uniform"); named looks keep their capitals.
const PLAIN_COLOR = /^((all|white|black|navy|blue|royal|red|green|gold|silver|gray|grey|orange|teal|aqua|purple|scarlet|maroon|burgundy|brown|yellow|powder|light|midnight|kelly|color|rush|throwback|alternate)\s*)+$/i;

/** The uniform in a sentence: "navy uniform", "navy jersey with white pants", "Pat Patriot uniform". */
export function nflLookPhrase(label: string): string {
  const [first, ...rest] = nflUniformName(label).replace(/\s*\((Announced|Expected|Confirmed)\)/gi, "").split(/\s*·\s*/);
  const name = PLAIN_COLOR.test(first) ? first.toLowerCase() : first;
  if (rest.length === 0) return `${name} uniform`;
  const extras = rest.map((p) => (/(Pants|Helmet|Socks)$/.test(p) ? p.toLowerCase() : p));
  const list = extras.length === 1 ? extras[0] : `${extras.slice(0, -1).join(", ")} and ${extras[extras.length - 1]}`;
  return `${name} jersey with ${list}`;
}

export function buildNflWear(
  entry: NflTeamEntry,
  latest: NflLatest | null,
  now: Date,
): { headline: WearHeadline | null; answers: WearAnswer[]; lead: string | null } {
  const n = entry.nickname;
  let week = nflCurrentWeek(now);
  // Once this week's game is already in the tracker (Thursday and Sunday
  // teams on a Monday), "this week" for the reader is the next game. Same once
  // its game day has passed on the kickoff file (12/11: a Thursday game not
  // yet logged in the tracker kept the box on it through Friday).
  const thisWeek = entry.games.find((g) => g.week === week);
  if (
    thisWeek &&
    !thisWeek.bye &&
    ((latest && latest.opponent.endsWith(` ${thisWeek.opponent}`)) || nflGameDayPassed(week, n, now))
  )
    week += 1;
  const game = entry.games.find((g) => g.week === week);
  const answers: WearAnswer[] = [];
  let headline: WearHeadline | null = null;

  if (game && game.bye) {
    const after = entry.games.find((g) => g.week > week && !g.bye);
    const a = `The ${n} are on their bye in Week ${week}, so there is no game this week.${
      after ? ` Next up is Week ${after.week} ${after.home ? "against" : "at"} the ${after.opponent}.` : ""
    }`;
    answers.push({ q: `What jerseys are the ${n} wearing this week?`, a });
    // Bye week: lead with the next game's jersey so the top of the page still
    // answers the search instead of opening on last week (Jake 11/13).
    if (after) {
      headline = {
        question: `What Are the ${n} Wearing Next Game?`,
        uniform: nflUniformName(after.uniform),
        confirmed: after.confirmed,
        detail: `Bye this week · Week ${after.week} · ${after.date ? after.date : nflKickoffDay(after.week, n) ?? after.window} · ${after.home ? "vs" : "at"} ${after.opponent}`,
        img: after.img,
        imgAlt: `${entry.name} ${after.uniform.split(" · ")[0]} jersey, ${after.confirmed ? "confirmed" : "expected"} for Week ${after.week}`,
        opponent: after.opponent,
      };
    }
  } else if (game) {
    // The real game day from the kickoff file; the week's range only when it is unknown.
    const when = game.date ?? nflKickoffDay(week, n, "long") ?? game.window;
    const where = game.home ? `at home against the ${game.opponent}` : `on the road at the ${game.opponent}`;
    const verb = game.confirmed ? "are wearing" : "are expected to wear";
    const source = game.confirmed ? "The team has confirmed it." : "The team has not confirmed it yet.";
    headline = {
      question: `What Are the ${n} Wearing This Week?`,
      uniform: nflUniformName(game.uniform),
      confirmed: game.confirmed,
      detail: `Week ${week} · ${when} · ${game.home ? "vs" : "at"} ${game.opponent}`,
      img: game.img,
      imgAlt: `${entry.name} ${game.uniform.split(" · ")[0]} jersey, ${game.confirmed ? "confirmed" : "expected"} for Week ${week} ${game.home ? "against" : "at"} the ${game.opponent}`,
      opponent: game.opponent,
    };
    const look = nflLookPhrase(game.uniform);
    answers.push(
      {
        q: `What jerseys are the ${n} wearing today?`,
        a: `In Week ${week} (${when}) the ${n} ${verb} their ${look} ${where}. ${source}`,
      },
      {
        q: `What color are the ${n} wearing this week?`,
        a: `${look.charAt(0).toUpperCase()}${look.slice(1)}, ${where} in Week ${week}. ${source}`,
      },
    );
  }

  if (latest) {
    const a = `In their most recent game, on ${latest.day}, ${latest.home ? "against" : "at"} the ${latest.opponent}, the ${n} wore ${nflComboSentence(latest)}. Final: ${latest.final}.`;
    answers.push(
      { q: `What uniform did the ${n} wear last week?`, a },
      { q: `What were the ${n} wearing in their last game?`, a },
    );
  }

  return { headline, answers, lead: nflLeadSentence(entry, game, week, week !== nflCurrentWeek(now)) };
}

/**
 * The one-sentence answer that opens an NFL team schedule post (12/11, for the
 * "what are the <team> wearing today / this week" searches): "This week (Week
 * 15, Sunday, December 20 vs. the Lions): the Vikings wear their Purple
 * Rivalries uniform, as announced by the team."
 *
 * Read off the same grid cell as the team bar. A starred cell is one the club
 * announced (week-of post or its published season schedule), so it says
 * "announced by the team", never "confirmed"; anything else is "expected".
 * Bye week, season over, no cell, or a cell with no jersey named: null.
 */
function nflLeadSentence(
  entry: NflTeamEntry,
  game: NflTeamEntry["games"][number] | undefined,
  week: number,
  isNextGame: boolean,
): string | null {
  if (!game || game.bye || !game.opponent) return null;
  const jersey = nflUniformName(game.uniform).replace(/\s*\((Announced|Expected|Confirmed)\)/gi, "").trim();
  if (!jersey || /^(tbd|tba|to be (announced|determined)|\?+)$/i.test(jersey)) return null;
  const when = nflKickoffDay(week, entry.nickname, "long") ?? game.date;
  const opp = `${game.home ? "vs." : "at"} the ${game.opponent}`;
  const verb = game.confirmed ? "wear" : "are expected to wear";
  return `${isNextGame ? "Next game" : "This week"} (Week ${week}${when ? `, ${when}` : ""} ${opp}): the ${entry.nickname} ${verb} their ${nflLeadLook(entry.nickname, game.uniform)}${game.confirmed ? ", as announced by the team" : ""}.`;
}

// Plain words for the lead sentence: colors and generic look words read in
// lower case; anything else is a name the club styles in capitals ("Summit
// White", "Hail Raiser", "Color Rush"). Two-word named looks made only of
// plain words are listed so they keep their capitals.
const LEAD_PLAIN = new Set([
  "white", "black", "navy", "blue", "royal", "red", "green", "gold", "silver", "gray", "grey", "orange", "teal",
  "aqua", "purple", "scarlet", "maroon", "burgundy", "brown", "yellow", "powder", "pewter", "midnight", "kelly",
  "light", "wolf", "throwback", "alternate", "alt", "primary",
]);
const LEAD_GENERIC = new Set(["throwback", "alternate"]);
const LEAD_NAMED = new Set(["midnight navy"]);
// Cells that name only part of the look; worded from the post itself.
const LEAD_OVERRIDE: Record<string, string> = {
  // Bills, Christmas at Denver: "the white set is paired with the red helmet".
  "Bills|Red Helmet": "white uniform with the red helmet",
};

const isPlainWord = (w: string) => LEAD_PLAIN.has(w.toLowerCase());
const listJoin = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** "Black Rivalries" -> "black Rivalries"; "All White" -> "all-white"; "Throwback Teal" -> "teal throwback". */
function leadName(raw: string): string {
  const name = raw.replace(/\bAlt\b/, "Alternate").trim();
  const all = /^All[- ](\w+)$/i.exec(name);
  if (all) return `all-${all[1].toLowerCase()}`;
  const on = /^(\w+) on (\w+)$/i.exec(name);
  if (on && isPlainWord(on[1]) && isPlainWord(on[2])) return `${on[1]}-on-${on[2]}`.toLowerCase();
  const words = name.split(/\s+/);
  if (!LEAD_NAMED.has(name.toLowerCase()) && words.every(isPlainWord)) {
    const lower = words.map((w) => w.toLowerCase());
    // "primary" leads, generic words go after the colors: "blue primary" ->
    // "primary blue", "throwback teal" -> "teal throwback".
    const head = lower.filter((w) => w === "primary");
    const colors = lower.filter((w) => w !== "primary" && !LEAD_GENERIC.has(w));
    return [...head, ...colors, ...lower.filter((w) => LEAD_GENERIC.has(w))].join(" ");
  }
  // A color in front of a club name or a year: "Black Rivalries", "Red 1994 Throwback".
  const lead = words.findIndex((w) => !isPlainWord(w));
  if (lead > 0 && /^(Rivalries|\d{4})$/.test(words[lead]))
    return [...words.slice(0, lead).map((w) => w.toLowerCase()), ...words.slice(lead)].join(" ");
  return name;
}

/** Pants, helmet or socks in a sentence: "Gold Pants" -> "gold pants", "Powder Pants" -> "powder blue pants", "Sol Pants" kept. */
const leadPiece = (p: string) =>
  p
    .replace(/^Powder Pants$/i, "Powder Blue Pants")
    .split(/\s+/)
    .map((w) => (w === "Sol" ? w : w.toLowerCase()))
    .join(" ");

/**
 * The uniform as the lead sentence says it, after "their": "white uniform",
 * "all-white uniform", "black Rivalries uniform", "Summit White uniform",
 * "purple jersey with white pants", "red jersey with the black helmet".
 */
export function nflLeadLook(nickname: string, label: string): string {
  const cleaned = nflUniformName(label)
    .replace(/\s*\((Announced|Expected|Confirmed|Worn)\)/gi, "")
    .replace(/★/g, "")
    .replace(/^Worn:\s*/i, "")
    .trim();
  const override = LEAD_OVERRIDE[`${nickname}|${cleaned}`];
  if (override) return override;

  const parts = cleaned.split(/\s*·\s*/).filter(Boolean);
  const helmets = parts.filter((p) => /Helmet$/i.test(p)).map(leadPiece);
  const lower = parts.filter((p) => /(Pants|Socks)$/i.test(p)).map(leadPiece);
  const rest = parts.filter((p) => !/(Helmet|Pants|Socks)$/i.test(p));
  let jersey = rest[0] ?? "";
  // "1936 Classic · White": the white version of a named look.
  if (rest[1] && rest[1].split(/\s+/).every(isPlainWord) && !jersey.split(/\s+/).every(isPlainWord)) jersey = `${rest[1]} ${jersey}`;
  // "Purple / White": jersey over pants.
  const slash = /^(\w+)\s*\/\s*(\w+)$/.exec(jersey);
  if (slash && isPlainWord(slash[1]) && isPlainWord(slash[2])) {
    jersey = slash[1];
    lower.unshift(`${slash[2].toLowerCase()} pants`);
  }
  if (!jersey) return nflLookPhrase(label);
  const name = leadName(jersey);
  if (/\b(uniform|jersey|set|look)$/i.test(name) && lower.length === 0 && helmets.length === 0) return name;

  // A plain color with pants or a helmet is a jersey; a full look stays a uniform.
  const plainColor = name.split(/\s+/).every(isPlainWord);
  const noun = lower.length || (helmets.length && plainColor) ? "jersey" : "uniform";
  const base = /\b(uniform|jersey|set|look)$/i.test(name) ? name : `${name} ${noun}`;
  const helmet = helmets.length ? `the ${listJoin(helmets)}` : "";
  if (lower.length) return `${base} with ${listJoin(lower)}${helmet ? ` and ${helmet}` : ""}`;
  return helmet ? `${base} with ${helmet}` : base;
}

/* -------------------------------------------------------------- College -- */

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export type CollegeGame = {
  ts: number;
  label: string;
  matchup: string;
  home: boolean;
  uniform: string;
  confirmed: boolean;
};

// One grid cell: date / matchup / uniform, e.g.
// "SEP 12" · "vs Ohio State" · "★ Burnt Orange" (a "· W 41-13 · A-" tail is dropped)
const COLLEGE_CELL =
  /<div style="[^"]*opacity:\s*0\.8\d?;">((?:[A-Z]{3} )?([A-Z]{3}) (\d{1,2}))<\/div>\s*<div style="[^"]*">(.*?)<\/div>\s*<div style="[^"]*">(.*?)<\/div>/g;

export function parseCollegeGrid(markdown: string): CollegeGame[] {
  const out: CollegeGame[] = [];
  for (const m of markdown.matchAll(COLLEGE_CELL)) {
    const month = MONTHS.indexOf(m[2]);
    if (month === -1) continue;
    // Bowl season spills into the new year.
    const year = month < 6 ? 2027 : 2026;
    const matchup = clean(m[4]);
    const raw = clean(m[5]);
    const confirmed = raw.startsWith("★");
    const uniform = raw.replace(/^★\s*/, "").split(" · ")[0].trim();
    if (!matchup || !uniform || /^bye$/i.test(matchup)) continue;
    const pretty = m[1].replace(/^[A-Z]{3} (?=[A-Z]{3} )/, "");
    out.push({
      ts: Date.UTC(year, month, Number(m[3])),
      label: pretty.charAt(0) + pretty.slice(1, 3).toLowerCase() + pretty.slice(3),
      matchup,
      home: /^vs/i.test(matchup),
      uniform,
      confirmed,
    });
  }
  return out.sort((a, b) => a.ts - b.ts);
}

/** "at home against UTSA" / "at Kentucky" */
const place = (g: CollegeGame) =>
  g.home ? `at home against ${g.matchup.replace(/^vs\.?\s+/i, "")}` : g.matchup;

export function buildCollegeWear(
  team: string,
  markdown: string,
  now: Date,
): { headline: WearHeadline | null; answers: WearAnswer[]; last: CollegeGame | null } {
  const games = parseCollegeGrid(markdown);
  if (games.length < 6) return { headline: null, answers: [], last: null };
  const today = todayPacific(now);

  const next = games.find((g) => g.ts > today || (g.ts === today && !g.confirmed)) ?? null;
  const last = [...games].reverse().find((g) => g.ts <= today && g.confirmed) ?? null;

  const answers: WearAnswer[] = [];
  let headline: WearHeadline | null = null;

  if (next) {
    const source = next.confirmed ? "The program has confirmed it." : "This is the expected look; it has not been confirmed yet.";
    headline = {
      question: `What Is ${team} Wearing This Week?`,
      uniform: next.uniform,
      confirmed: next.confirmed,
      detail: `${next.label} · ${next.matchup}`,
      opponent: next.matchup.replace(/^(vs\.?|at)\s+/i, "").trim(),
    };
    answers.push(
      {
        q: `What uniform is ${team} wearing today?`,
        a: `${team} plays next on ${next.label}, ${place(next)}, in ${next.uniform}. ${source}`,
      },
      {
        q: `What color is ${team} wearing this week?`,
        a: `${next.uniform}, ${place(next)} on ${next.label}. ${source}`,
      },
    );
  }

  if (last) {
    answers.push({
      q: `What did ${team} wear last week?`,
      a: `On ${last.label}, ${place(last)}, ${team} wore ${last.uniform}, confirmed from the game.`,
    });
  }

  return { headline, answers, last };
}

/* ------------------------------------------------------------------ MLB -- */

/**
 * Reads the dated "What the <Team> Are Wearing" block that
 * scripts/mlb-wearing-blocks.mjs writes into each MLB schedule post.
 */
export type MlbWearingBlock = {
  /** Raw block HTML, for fields only one reader needs (the cap). */
  html: string;
  /** "Tuesday, October 13, 2026" (raw, may carry entities). */
  date: string;
  /** "Road Gray", or "NO GAME TODAY" on an off day. */
  uniform: string;
  /** "Confirmed" or "Expected &middot; we confirm it the morning after". */
  status: string;
  /** "Guardians at Tampa Bay Rays &middot; 8:00 PM ET". */
  matchup: string;
};

/** The dated block's fields, shared by the wear answers and the game-day title. */
export function readMlbWearingBlock(contentHtml: string): MlbWearingBlock | null {
  const block = /<div data-mlb-wearing[\s\S]*?Every jersey they have worn/.exec(contentHtml);
  if (!block) return null;
  const b = block[0];
  const date = /rgba\(255,255,255,0\.9\);">([^<]+)</.exec(b)?.[1];
  const uniform = /font-size: 2em;[^"]*">([^<]+)</.exec(b)?.[1];
  const status = /letter-spacing: 1px;">([^<]+)</.exec(b)?.[1];
  const matchup = /margin-top: 14px;[^"]*">([^<]+)</.exec(b)?.[1];
  if (!date || !uniform || !status || !matchup) return null;
  return { html: b, date, uniform, status, matchup };
}

export function buildMlbWear(
  team: string,
  contentHtml: string,
  now: Date = new Date(),
): WearAnswer[] {
  const block = readMlbWearingBlock(contentHtml);
  if (!block) return [];
  const { html: b, date, uniform, status, matchup } = block;

  // On an off day scripts/mlb-wearing-blocks.mjs writes "NO GAME TODAY" into the
  // uniform slot, so the generic path below rendered "are expected to wear the NO
  // GAME TODAY" on every club's schedule post. Answer the off day plainly instead.
  if (/^NO GAME TODAY$/i.test(clean(uniform))) {
    const off = `For ${clean(date)}, the ${team} are off, so there is no uniform to confirm today. We confirm every jersey once we see it, and the full season plan is in the table below.`;
    return [
      { q: `What jerseys are the ${team} wearing today?`, a: off },
      { q: `What color are the ${team} wearing today?`, a: off },
    ];
  }

  const confirmed = /confirmed/i.test(status);
  const game = clean(matchup).split(" · ")[0];
  // The block carries the date it was written for. While that is still today,
  // a confirmed uniform is one the club is wearing right now, not one it wore.
  const blockDate = clean(date);
  const isToday = blockDate === mlbEtTodayLong(now);
  const verb = confirmed ? (isToday ? "are wearing" : "wore") : "are expected to wear";
  const a = `For ${blockDate} (${game}), the ${team} ${verb} the ${clean(uniform)}. ${confirmed ? "Confirmed." : "Not confirmed yet."}`;

  const out: WearAnswer[] = [
    { q: `What jerseys are the ${team} wearing today?`, a },
    { q: `What color are the ${team} wearing today?`, a },
  ];

  // The block carries the cap from MLB's uniform feed once the jersey is confirmed.
  const cap = /data-cap="([^"]+)"/.exec(b)?.[1];
  if (cap && confirmed) {
    out.push({
      q: `What hat are the ${team} wearing today?`,
      a: `For ${blockDate} (${game}), the ${team} ${isToday ? "are wearing" : "wore"} the ${clean(cap)} cap with the ${clean(uniform)}.`,
    });
  }
  return out;
}

/** Lower-cased, punctuation-free form used to drop duplicate FAQ questions. */
export const normQuestion = (q: string) => q.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
