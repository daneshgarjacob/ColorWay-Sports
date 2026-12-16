// Server-side: turns content/data/nba-rosters-2026-27.json (fetched from ESPN by
// scripts/fetch-nba-rosters.mjs) into the lean list the simulator ships to the
// browser. Only the fields the game shows or uses go over the wire; the value
// number is computed here once, at build time.
import data from "@/content/data/nba-rosters-2026-27.json";
import { playerValue, type StatLine, type XTeam } from "@/lib/expansionDraft";

type RawPlayer = {
  id: string;
  name: string;
  position: string;
  age: number | null;
  jersey: string | null;
  gp: number;
  min?: number;
  pts?: number;
  reb?: number;
  ast?: number;
  last?: StatLine & { min?: number };
};
type RawTeam = { slug: string; name: string; players: RawPlayer[] };

export const ROSTERS_FETCHED: string = (data as { fetched: string }).fetched;

export function expansionTeams(): XTeam[] {
  return (data.teams as RawTeam[]).map((t) => ({
    slug: t.slug,
    name: t.name,
    players: t.players
      .filter((p) => p.name)
      .map((p) => ({
        id: p.id,
        n: p.name,
        pos: p.position,
        j: p.jersey,
        age: p.age,
        gp: p.gp ?? 0,
        pts: p.pts ?? 0,
        reb: p.reb ?? 0,
        ast: p.ast ?? 0,
        v: playerValue(p, p.last, p.age),
      })),
  }));
}
