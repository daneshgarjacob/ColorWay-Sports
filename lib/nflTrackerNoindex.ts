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
//
// Review 2026-12-20 (Search Console, 7 days vs the 7 before): Bengals schedule
// story 402 clicks vs 241, 49ers story 42 vs 11; the two hidden trackers lost 7
// clicks between them. Jake approved all 32 the same day. NOINDEX_ALL_TEAMS
// covers every /nfl-tracker/<team> page (the /nfl-tracker hub stays indexed).
// To revert: set it to false (the two original test teams stay hidden) and
// empty the list.
//
// Reverted 2026-12-27 (Jake: "show them again"). One week in, trackers plus
// schedule stories together had 4,739 Google clicks vs 5,263 the week before,
// the schedule stories were flat, and tracker pages now earn about $10 per
// 1,000 views with the ad slots added 12/22. All 32 are indexed and back in
// the sitemap. Recheck around 1/3.
export const NOINDEX_ALL_TEAMS = false;
export const NOINDEX_TEST_TEAMS: readonly string[] = [];

export const isNoindexTestTeam = (key: string) =>
  NOINDEX_ALL_TEAMS || NOINDEX_TEST_TEAMS.includes(key);
