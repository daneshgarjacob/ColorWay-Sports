// /nfl-tracker/<team> pages that tell Google "noindex, follow" (Search Console
// 12/11: these pages sit at position 7-8 for "what are the <team> wearing
// today" at about 1% CTR while the club's schedule story ranks about 4 at about
// 8%; the canonical to the story alone was being ignored).
//
// Test started 2026-12-11: do the schedule stories gain the 'wearing today'
// queries? Review 2026-12-18; either extend to all 32 or remove.
//
// To extend: add tracker keys (the URL slug after /nfl-tracker/). To revert:
// empty the list. The page and app/sitemap.ts both read it, so nothing else
// needs to change.
export const NOINDEX_TEST_TEAMS: readonly string[] = ["bengals", "49ers"];

export const isNoindexTestTeam = (key: string) => NOINDEX_TEST_TEAMS.includes(key);
