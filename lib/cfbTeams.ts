import fs from "fs";
import path from "path";
import { TEAM_LOGOS, TEAM_LOGO_BY_SLUG, teamSlug } from "./teamLogos";
import cfbJerseyData from "@/content/data/cfb-jersey-images.json";

// One lookup for college football teams, shared by /weekend and /bowl-games.
// Built only from what the site already has: the college schedule posts
// (school name, team slug, colour, link), the ESPN logo map, and the jersey
// tile map (content/data/cfb-jersey-images.json). Reads content/, never
// public/, so it also works when a page re-renders on Vercel.

export type CfbTeam = {
  /** Team slug used across the site, e.g. "texas-longhorns". */
  id: string;
  /** Short school name, e.g. "Texas". */
  school: string;
  /** Full ESPN name, e.g. "Texas Longhorns", when we have the logo. */
  fullName?: string;
  logo?: string;
  /** "/stories/texas-uniform-schedule-2026" when we have a schedule post. */
  schedule?: string;
  color?: string;
  /** Jersey tiles by colour word ("white" -> "/images/cfb-jerseys/..."). */
  closet: Record<string, string>;
};

const CFB_JERSEYS = cfbJerseyData as Record<string, Record<string, string>>;

// Words that make "Texas Tech" a different school from "Texas", so a school
// name never borrows a longer school's logo.
const QUALIFIERS = new Set(["tech", "state", "a&m", "christian", "southern", "international", "atlantic", "methodist", "carolina", "kentucky", "illinois", "michigan", "florida", "georgia", "texas", "mexico", "dakota"]);

let cache: { byId: Map<string, CfbTeam>; bySchool: Map<string, CfbTeam> } | null = null;

function load() {
  if (cache) return cache;
  const byId = new Map<string, CfbTeam>();
  const bySchool = new Map<string, CfbTeam>();
  const dir = path.join(process.cwd(), "content", "posts");
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith("-uniform-schedule-2026.md"));
  } catch {
    files = [];
  }
  for (const f of files) {
    const head = fs.readFileSync(path.join(dir, f), "utf8").slice(0, 1500);
    if (!/^league: "?college"?/m.test(head)) continue;
    const id = head.match(/^teams: \["([^"]+)"/m)?.[1];
    const school = head.match(/^title: "(.+?) Uniform Schedule/m)?.[1];
    if (!id || !school) continue;
    const logo = TEAM_LOGO_BY_SLUG[id];
    const fullName = Object.keys(TEAM_LOGOS).find((n) => TEAM_LOGOS[n] === logo);
    const t: CfbTeam = {
      id,
      school,
      fullName,
      logo,
      schedule: `/stories/${f.replace(/\.md$/, "")}`,
      color: head.match(/^gradient: "[^"]*?(#[0-9a-fA-F]{6})/m)?.[1],
      closet: CFB_JERSEYS[id] ?? {},
    };
    byId.set(id, t);
    bySchool.set(school.toLowerCase(), t);
  }
  cache = { byId, bySchool };
  return cache;
}

function fromLogoMap(id: string): CfbTeam | undefined {
  const logo = TEAM_LOGO_BY_SLUG[id];
  if (!logo || !logo.includes("/ncaa-")) return undefined;
  const fullName = Object.keys(TEAM_LOGOS).find((n) => TEAM_LOGOS[n] === logo);
  return { id, school: fullName ?? id, fullName, logo, closet: CFB_JERSEYS[id] ?? {} };
}

/** A team by its slug ("texas-longhorns"). */
export function cfbTeamById(id: string): CfbTeam | undefined {
  return load().byId.get(id) ?? fromLogoMap(id);
}

/** A team by the short school name a story uses ("Texas", "UTSA"). */
export function cfbTeamBySchool(school: string): CfbTeam | undefined {
  const key = school.trim().toLowerCase();
  const hit = load().bySchool.get(key);
  if (hit) return hit;
  // No schedule post: find the ESPN logo whose full name is "<school> <mascot>".
  for (const [name, logo] of Object.entries(TEAM_LOGOS)) {
    if (!logo.includes("/ncaa-") || !name.toLowerCase().startsWith(`${key} `)) continue;
    const rest = name.slice(key.length + 1).toLowerCase().split(" ");
    if (rest.length > 2 || QUALIFIERS.has(rest[0])) continue;
    const id = teamSlug(name);
    return { id, school: school.trim(), fullName: name, logo, closet: CFB_JERSEYS[id] ?? {} };
  }
  return undefined;
}

/**
 * The jersey tile for a look written in words ("red helmet, red jersey,
 * silver pants" or "White"). Matches the jersey colour against the team's
 * tiles; returns undefined when we have no tile in that colour.
 */
export function cfbLookTile(team: CfbTeam | undefined, look: string): string | undefined {
  if (!team) return undefined;
  const closet = team.closet;
  const l = look.toLowerCase();
  // The words right before "jersey"; with no "jersey", the last comma part
  // ("Navy SEALs tribute, white" -> "white"), so a name never reads as a colour.
  const jerseyPart = l.match(/([a-z' -]+?)\s+jersey/)?.[1] ?? l.split(",").pop() ?? l;
  const words = jerseyPart.split(/[^a-z]+/).reverse();
  for (const w of words) {
    if (!w) continue;
    const hit = closet[w] ?? closet[w.replace(/s$/, "")];
    if (hit) return hit;
  }
  return undefined;
}

/** Up to three letters for a school with no logo ("JSU"-style monogram). */
export function monogram(school: string): string {
  const words = school.replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return words.map((w) => w[0]).join("").slice(0, 4).toUpperCase();
}
