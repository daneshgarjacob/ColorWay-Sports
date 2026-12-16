// NBA Expansion Draft Simulator: the value number and the draft engine.
//
// Client-safe (no JSON import): the page builds the lean roster list on the
// server with lib/expansionDraftData.ts and hands it to the client component.
//
// RULES (stand-in): the NBA has set no rules for a Las Vegas / Seattle expansion
// draft. We use the last one's, Charlotte 2004, per the NBA's own summary:
// each club protects up to 8 players, a new club may take at most ONE player
// from any existing club, and must take at least 14. With two new clubs we
// apply "one per existing club" across both of them together, and cap each new
// club at 15 so the 30 existing clubs (one player each at most) can cover both.

// ---------- data shapes ----------

/** A player as shipped to the browser: only the fields the game shows or uses. */
export type XPlayer = {
  id: string;
  n: string; // name
  pos: string; // G / F / C / PG etc.
  j: string | null; // jersey
  age: number | null;
  gp: number; // 2026-27 games played
  pts: number; // 2026-27 per game (0 if none)
  reb: number;
  ast: number;
  v: number; // simulator value (see playerValue)
};

export type XTeam = { slug: string; name: string; players: XPlayer[] };

export type NewTeam = "LV" | "SEA";
export const NEW_TEAMS: NewTeam[] = ["LV", "SEA"];
export const NEW_TEAM_NAME: Record<NewTeam, string> = { LV: "Las Vegas", SEA: "Seattle" };
export const other = (t: NewTeam): NewTeam => (t === "LV" ? "SEA" : "LV");

export const PROTECT_MAX = 8;
export const MIN_PICKS = 14;
export const MAX_PICKS = 15;

// ---------- the value number ----------
//
// Plain English (mirrored in the "How the simulator picks" section on the page):
//  1. Production = points + 1.2 x rebounds + 1.5 x assists per game, averaged over
//     this season and last season together, weighted by games played in each.
//  2. Games factor = 0.6 + 0.4 x (games played over both seasons / 60, capped at 1).
//     A player who has barely played keeps 60% of his production number.
//  3. Age factor (the new clubs would not play until 2029-30): 23 or younger x1.08,
//     24-27 x1.04, 28-31 x1.00, 32-34 x0.92, 35 or older x0.85.
//  Value = production x games factor x age factor, rounded to one decimal.

export const W_REB = 1.2;
export const W_AST = 1.5;
export const GAMES_FULL = 60;

export type StatLine = { gp: number; pts?: number; reb?: number; ast?: number };

export function production(now: StatLine | null | undefined, last: StatLine | null | undefined): { prod: number; games: number } {
  const rows = [now, last].filter((r): r is StatLine => !!r && r.gp > 0);
  const games = rows.reduce((s, r) => s + r.gp, 0);
  if (!games) return { prod: 0, games: 0 };
  const total = rows.reduce((s, r) => s + r.gp * ((r.pts ?? 0) + W_REB * (r.reb ?? 0) + W_AST * (r.ast ?? 0)), 0);
  return { prod: total / games, games };
}

export function gamesFactor(games: number): number {
  return 0.6 + 0.4 * Math.min(1, games / GAMES_FULL);
}

export function ageFactor(age: number | null | undefined): number {
  if (age == null) return 1;
  if (age <= 23) return 1.08;
  if (age <= 27) return 1.04;
  if (age <= 31) return 1;
  if (age <= 34) return 0.92;
  return 0.85;
}

export function playerValue(now: StatLine | null | undefined, last: StatLine | null | undefined, age: number | null | undefined): number {
  const { prod, games } = production(now, last);
  return Math.round(prod * gamesFactor(games) * ageFactor(age) * 10) / 10;
}

// ---------- ordering ----------

/** Best first by value; ties broken by name so every run is repeatable. */
export function byValue(a: XPlayer, b: XPlayer): number {
  return b.v - a.v || a.n.localeCompare(b.n) || a.id.localeCompare(b.id);
}

/** The computer's protection list for a club: its top 8 by value. */
export function autoProtect(team: XTeam): string[] {
  return [...team.players].sort(byValue).slice(0, PROTECT_MAX).map((p) => p.id);
}

// ---------- the draft ----------

export type Pick = {
  n: number; // overall pick number, 1-based
  team: NewTeam;
  playerId: string;
  from: string; // existing club slug
  by: "cpu" | "you";
};

export type DraftState = {
  first: NewTeam; // who picks first (coin flip)
  picks: Pick[];
  done: NewTeam[]; // clubs that have stopped picking (passed on a 15th, or hit 15)
};

export type DraftContext = {
  teams: XTeam[];
  protectedIds: Set<string>; // every protected player, all 30 clubs
  playerTeam: Map<string, string>; // player id -> club slug
  playerById: Map<string, XPlayer>;
};

/** Build the draft context: your club uses your list, the other 29 auto-protect. */
export function makeContext(teams: XTeam[], yourSlug: string | null, yourProtected: string[]): DraftContext {
  const protectedIds = new Set<string>();
  const playerTeam = new Map<string, string>();
  const playerById = new Map<string, XPlayer>();
  for (const t of teams) {
    for (const p of t.players) {
      playerTeam.set(p.id, t.slug);
      playerById.set(p.id, p);
    }
    const valid = new Set(t.players.map((p) => p.id));
    const list = t.slug === yourSlug ? yourProtected.filter((id) => valid.has(id)).slice(0, PROTECT_MAX) : autoProtect(t);
    for (const id of list) protectedIds.add(id);
  }
  return { teams, protectedIds, playerTeam, playerById };
}

export const countFor = (s: DraftState, t: NewTeam) => s.picks.filter((p) => p.team === t).length;

/** Clubs that have already lost a player (to either new club). */
export function raidedClubs(s: DraftState): Set<string> {
  return new Set(s.picks.map((p) => p.from));
}

/** Players a new club may take right now: exposed, not taken, from a club not yet raided. */
export function eligible(ctx: DraftContext, s: DraftState): XPlayer[] {
  const raided = raidedClubs(s);
  const out: XPlayer[] = [];
  for (const t of ctx.teams) {
    if (raided.has(t.slug)) continue;
    for (const p of t.players) if (!ctx.protectedIds.has(p.id)) out.push(p);
  }
  return out.sort(byValue);
}

/** Whose turn it is, or null when the draft is over. Picks alternate; a club that is done is skipped. */
export function onTheClock(ctx: DraftContext, s: DraftState): NewTeam | null {
  if (eligible(ctx, s).length === 0) return null;
  const isDone = (t: NewTeam) => s.done.includes(t) || countFor(s, t) >= MAX_PICKS;
  const turn = s.picks.length % 2 === 0 ? s.first : other(s.first);
  if (!isDone(turn)) return turn;
  if (!isDone(other(turn))) return other(turn);
  return null;
}

/**
 * A computer club takes a 15th player only if the best one left is worth at least
 * this much on the value scale (about a rotation player's line). Otherwise it
 * stops at 14, which is how a club can come out of the draft without losing anyone.
 */
export const FIFTEENTH_PICK_MIN = 18;

export function makePick(ctx: DraftContext, s: DraftState, team: NewTeam, playerId: string, by: "cpu" | "you"): DraftState {
  if (onTheClock(ctx, s) !== team) return s;
  if (!eligible(ctx, s).some((p) => p.id === playerId)) return s;
  const from = ctx.playerTeam.get(playerId)!;
  const picks = [...s.picks, { n: s.picks.length + 1, team, playerId, from, by }];
  const done = countFor({ ...s, picks }, team) >= MAX_PICKS && !s.done.includes(team) ? [...s.done, team] : s.done;
  return { ...s, picks, done };
}

/** Stop a club at 14 (only allowed once it has 14). */
export function stopAt14(ctx: DraftContext, s: DraftState, team: NewTeam): DraftState {
  if (onTheClock(ctx, s) !== team || countFor(s, team) < MIN_PICKS) return s;
  return { ...s, done: [...s.done, team] };
}

/** One computer decision for the club on the clock. */
export function cpuStep(ctx: DraftContext, s: DraftState): DraftState {
  const team = onTheClock(ctx, s);
  if (!team) return s;
  const best = eligible(ctx, s)[0];
  if (!best) return s;
  if (countFor(s, team) >= MIN_PICKS && best.v < FIFTEENTH_PICK_MIN) return stopAt14(ctx, s, team);
  return makePick(ctx, s, team, best.id, "cpu");
}

/** Let the computer run until the draft ends or it is the human GM's turn. */
export function runUntilYou(ctx: DraftContext, s: DraftState, gm: NewTeam | null): DraftState {
  let cur = s;
  for (let guard = 0; guard < 100; guard++) {
    const t = onTheClock(ctx, cur);
    if (!t || t === gm) return cur;
    const next = cpuStep(ctx, cur);
    if (next === cur) return cur;
    cur = next;
  }
  return cur;
}

export const newDraft = (first: NewTeam): DraftState => ({ first, picks: [], done: [] });

/** Rule check used by the page's self-test and the scratch fuzz script. Returns problems found. */
export function checkRules(ctx: DraftContext, s: DraftState): string[] {
  const errs: string[] = [];
  const seenClub = new Set<string>();
  const seenPlayer = new Set<string>();
  for (const p of s.picks) {
    if (ctx.protectedIds.has(p.playerId)) errs.push(`protected player taken: ${p.playerId}`);
    if (seenPlayer.has(p.playerId)) errs.push(`player taken twice: ${p.playerId}`);
    seenPlayer.add(p.playerId);
    if (seenClub.has(p.from)) errs.push(`club lost two players: ${p.from}`);
    seenClub.add(p.from);
    if (ctx.playerTeam.get(p.playerId) !== p.from) errs.push(`wrong club on pick ${p.n}`);
  }
  if (onTheClock(ctx, s) === null) {
    for (const t of NEW_TEAMS) {
      const c = countFor(s, t);
      if (c < MIN_PICKS || c > MAX_PICKS) errs.push(`${t} ended with ${c}`);
    }
  }
  return errs;
}

// ---------- share text ----------

export const DRAFT_SHARE_URL = "https://www.colorwaysports.com/nba-expansion-draft";
/** Longest summary before the link, so the whole post fits on X (a link counts as 23). */
export const SHARE_MAX = 259;

const SUFFIX = /^(Jr\.?|Sr\.?|II|III|IV|V)$/i;

/** "Shai Gilgeous-Alexander" -> "Gilgeous-Alexander"; "Jaren Jackson Jr." -> "Jackson Jr." */
export function lastName(full: string): string {
  const w = full.trim().split(/\s+/);
  if (w.length <= 1) return full.trim();
  return w.length > 2 && SUFFIX.test(w[w.length - 1]) ? w.slice(-2).join(" ") : w[w.length - 1];
}

/**
 * The share message: who you protected, who you lost, and each new team's
 * first picks, then the link. Tries the fullest version first and drops
 * detail until the part before the link is at most SHARE_MAX characters.
 */
export function shareText(ctx: DraftContext, s: DraftState, yourSlug: string, yourProtected: string[]): string {
  const team = ctx.teams.find((t) => t.slug === yourSlug);
  const name = (id: string) => ctx.playerById.get(id)?.n ?? "";
  const prot = yourProtected.map(name).filter(Boolean);
  const lost = s.picks.find((p) => p.from === yourSlug);
  const nick = team ? team.name.split(" ").slice(-1)[0] : "";
  const tail = "Run your own NBA expansion draft:";
  // Two players in the message with the same last name (Jalen and Jaylin Williams) keep their full names.
  const mentioned = [...prot, ...(lost ? [name(lost.playerId)] : []), ...NEW_TEAMS.flatMap((t) => s.picks.filter((p) => p.team === t).slice(0, 3).map((p) => name(p.playerId)))];
  const seen = new Map<string, Set<string>>();
  for (const n of mentioned) seen.set(lastName(n), (seen.get(lastName(n)) ?? new Set()).add(n));
  const sharedLast = new Set([...seen].filter(([, full]) => full.size > 1).map(([l]) => l));

  const build = (protNames: string[], extra: number, firstPicks: number, lastOnly: boolean, withTail: boolean) => {
    const nm = (n: string) => (lastOnly && !sharedLast.has(lastName(n)) ? lastName(n) : n);
    const list = protNames.map(nm);
    const protPart = !list.length ? "nobody" : extra > 0 ? `${list.join(", ")} and ${extra} more` : listJoin(list);
    const lines = [
      `I protected ${protPart} on the ${nick}.`,
      lost ? `${NEW_TEAM_NAME[lost.team]} took ${nm(name(lost.playerId))}.` : `Neither new team took anyone from us.`,
    ];
    if (firstPicks > 0) {
      for (const t of NEW_TEAMS) {
        const top = s.picks.filter((p) => p.team === t).slice(0, firstPicks).map((p) => nm(name(p.playerId)));
        if (top.length) lines.push(`${NEW_TEAM_NAME[t]} opened with ${listJoin(top)}.`);
      }
    }
    if (withTail) lines.push(tail);
    // A name ending in "Jr." already closes the sentence.
    return lines.map((l) => l.replace(/\.\.$/, ".")).join(" ");
  };

  // Fullest first: full names, then last names, then fewer first picks, then "and N more".
  const levels = [[3, false], [3, true], [2, true], [1, true], [0, true]] as const;
  const tries: string[] = [];
  for (const withTail of [true, false]) {
    for (const [firstPicks, lastOnly] of levels) tries.push(build(prot, 0, firstPicks, lastOnly, withTail));
    for (let keep = prot.length - 1; keep >= 2; keep--)
      for (const [firstPicks] of levels.slice(1)) tries.push(build(prot.slice(0, keep), prot.length - keep, firstPicks, true, withTail));
  }
  const summary = tries.find((t) => t.length <= SHARE_MAX) ?? tries[tries.length - 1].slice(0, SHARE_MAX);
  return `${summary} ${DRAFT_SHARE_URL}`;
}

function listJoin(a: string[]): string {
  if (a.length <= 1) return a.join("");
  if (a.length === 2) return `${a[0]} and ${a[1]}`;
  return `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`;
}
