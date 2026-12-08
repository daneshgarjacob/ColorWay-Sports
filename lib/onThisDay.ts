/**
 * On This Day In Uniforms (draft, 12/7). Data: content/data/on-this-day.json,
 * keyed "MM-DD". Every entry must carry a source page that confirms the exact
 * month and day, not just the year. scripts/on-this-day-check.mjs reports the
 * next 14 days that have no entry.
 *
 * Not linked from the homepage or nav yet: the owner reviews it first.
 */
import data from "@/content/data/on-this-day.json";
import { etToday } from "@/lib/jerseyOfTheDay";
import { srcSetFor } from "@/lib/imageVariants";
import { cfbTeamBySchool } from "@/lib/cfbTeams";
import { LEAGUE_LOGOS, TEAM_LOGOS, TEAM_LOGO_BY_SLUG, displayNameForSlug, teamSlug } from "@/lib/teamLogos";

export interface OnThisDayEntry {
  year: number;
  league: string;
  teams: string[];
  headline: string;
  text: string;
  sourceUrl: string;
  sourceName: string;
  relatedSlug?: string;
  /** Optional photo under the headline (a path under public/images/on-this-day). Run
   *  the image diet (scripts/compress-images.mjs) after adding one. */
  image?: string;
  /** Alt text for `image`; falls back to the headline. */
  imageAlt?: string;
  /** Credit line shown centered under the image, e.g. "Image via AtlantaFalcons.com". */
  imageCredit?: string;
  /** Page the credit links to. */
  imageCreditUrl?: string;
  /** Pixel size of `image`, so the page reserves the space before it loads. */
  imageWidth?: number;
  imageHeight?: number;
}

export const OTD_PATH = "/on-this-day";

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

const ALL = data as Record<string, OnThisDayEntry[]>;

/** Every "MM-DD" with at least one entry, in calendar order. */
export function otdDates(): string[] {
  return Object.keys(ALL)
    .filter((k) => /^\d{2}-\d{2}$/.test(k) && (ALL[k]?.length ?? 0) > 0)
    .sort();
}

/** Entries for a "MM-DD", oldest first. */
export function otdEntries(mmdd: string): OnThisDayEntry[] {
  return [...(ALL[mmdd] ?? [])].sort((a, b) => a.year - b.year);
}

/** "12-07" -> "december-7" (the URL segment). */
export function otdSlug(mmdd: string): string {
  const [m, d] = mmdd.split("-").map(Number);
  return `${MONTHS[m - 1]}-${d}`;
}

/** "december-7" -> "12-07", or null if it is not a real calendar day. */
export function otdFromSlug(slug: string): string | null {
  const m = slug.toLowerCase().match(/^([a-z]+)-(\d{1,2})$/);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1]) + 1;
  const day = Number(m[2]);
  if (month < 1 || day < 1) return null;
  // 2024 is a leap year, so Feb 29 counts as a real day.
  const probe = new Date(Date.UTC(2024, month - 1, day));
  if (probe.getUTCMonth() !== month - 1) return null;
  return `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "12-07" -> "December 7". */
export function otdLabel(mmdd: string): string {
  const [m, d] = mmdd.split("-").map(Number);
  const name = MONTHS[m - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${d}`;
}

/** Today's "MM-DD" in US Eastern time (same clock as Jersey of the Day). */
export function otdToday(): string {
  return etToday().slice(5);
}

/** Previous and next dates that have entries, wrapping around the year. */
export function otdNeighbors(mmdd: string): { prev: string | null; next: string | null } {
  const dates = otdDates();
  if (dates.length === 0) return { prev: null, next: null };
  const before = dates.filter((d) => d < mmdd);
  const after = dates.filter((d) => d > mmdd);
  const prev = before.length ? before[before.length - 1] : dates[dates.length - 1];
  const next = after.length ? after[0] : dates[0];
  return { prev: prev === mmdd ? null : prev, next: next === mmdd ? null : next };
}

export function otdTitle(mmdd: string): string {
  return `On This Day In Uniform History: ${otdLabel(mmdd)}`;
}

export function otdDescription(mmdd: string): string {
  const entries = otdEntries(mmdd);
  const lead = entries.map((e) => `${e.year}: ${e.headline}`).join(". ");
  const base = `What happened in sports uniforms on ${otdLabel(mmdd)}: logo unveilings, jersey debuts and retired numbers, each with its source.`;
  const full = lead ? `${base} ${lead}.` : base;
  return full.length > 220 ? `${full.slice(0, 217).replace(/\s+\S*$/, "")}...` : full;
}

// ---------------------------------------------------------------------------
// Card tile (12/8). The homepage card shows a 96px tile every day it can,
// without a drawn stand-in. Resolved server-side, first hit wins:
//   1. the entry's own image;
//   2. the teams' logos (one, or two side by side), or the league logo when a
//      team has no logo of its own (old names like the St. Louis Rams).
// Nothing resolves -> no tile, text only.

export type OtdTile =
  | { kind: "image"; src: string; srcSet?: string; alt: string; source: "entry" }
  | { kind: "logos"; logos: { src: string; alt: string }[]; source: "teams" | "league" };

// Real league marks only; the college ball icons are drawn in-house, so they are left out.
const OTD_LEAGUE_LOGOS: Record<string, { src: string; name: string }> = {
  NFL: { src: LEAGUE_LOGOS.nfl, name: "NFL" },
  NBA: { src: LEAGUE_LOGOS.nba, name: "NBA" },
  MLB: { src: LEAGUE_LOGOS.mlb, name: "MLB" },
  NHL: { src: LEAGUE_LOGOS.nhl, name: "NHL" },
};

/** A logo for a team name as an entry writes it ("Army", "Miami Heat"). Historic names stay unresolved. */
function otdTeamLogo(name: string, league: string): { src: string; slug: string; fullName: string } | null {
  const exact = TEAM_LOGOS[name];
  if (exact) return { src: exact, slug: teamSlug(name), fullName: name };
  if (/college/i.test(league)) {
    const cfb = cfbTeamBySchool(name);
    if (cfb?.logo) return { src: cfb.logo, slug: cfb.id, fullName: cfb.fullName ?? name };
    // Basketball-only schools (Creighton) live in the slug map.
    const prefix = `${teamSlug(name)}-`;
    const hit = Object.entries(TEAM_LOGO_BY_SLUG).find(([s, src]) => s.startsWith(prefix) && src.includes("/ncaa-"));
    if (hit) return { src: hit[1], slug: hit[0], fullName: displayNameForSlug(hit[0]) };
  }
  return null;
}

export function otdTile(entry: OnThisDayEntry): OtdTile | null {
  if (entry.image) {
    return { kind: "image", src: entry.image, srcSet: srcSetFor(entry.image), alt: entry.imageAlt ?? entry.headline, source: "entry" };
  }
  const teams = entry.teams.map((t) => otdTeamLogo(t, entry.league));

  // Jake 12/8: a related story's cover can show a different year's uniform than the
  // headline, so it is not used; logos unless the entry has its own exact photo.
  if (teams.length > 0 && teams.length <= 2 && teams.every(Boolean)) {
    return { kind: "logos", source: "teams", logos: teams.map((t) => ({ src: t!.src, alt: `${t!.fullName} logo` })) };
  }
  const league = OTD_LEAGUE_LOGOS[entry.league];
  if (league) return { kind: "logos", source: "league", logos: [{ src: league.src, alt: `${league.name} logo` }] };
  return null;
}
