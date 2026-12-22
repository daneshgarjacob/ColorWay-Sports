import { MetadataRoute } from "next";
import { getAllPosts, type PostMeta } from "@/lib/posts";
import { getAllNewsMeta } from "@/lib/news";
import { allTeamKeys } from "@/lib/mlbTrackerTeamIndex";
import { allNflTeamKeys } from "@/lib/nflTrackerTeamIndex";
import { isNoindexTestTeam } from "@/lib/nflTrackerNoindex";
import { indexableLeagues, indexableTeams } from "@/lib/storyFilters";
import { AUTHORS, getAuthor } from "@/lib/authors";
import { getAllQuizzes } from "@/lib/quiz";
import {
  allRecordTeams,
  NBA_RECORDS_THROUGH,
  NHL_RECORDS_THROUGH,
  type RecordLeague,
  type RecordTeam,
} from "@/lib/uniformRecords";
import { ARCHIVE_BASE, ARCHIVE_THROUGH, archiveTeams } from "@/lib/uniformArchive";
import { groupStories } from "@/lib/browse";
import { LEAGUE_HUBS, TEAM_GROUPS } from "@/lib/teamGroups";
import teamPageIds from "@/content/data/team-page-ids.json";
import { getBowlGames } from "@/lib/bowlGames";
import { storyModifiedIso, toIso } from "@/lib/articleMeta";
import { pickFor } from "@/lib/jerseyOfTheDay";
import { otdDates, otdSlug } from "@/lib/onThisDay";

// Built once per deploy and served from the CDN. Without this the sitemap was
// rendered on demand for every crawler hit, re-parsing all posts each time.
export const dynamic = "force-static";

// lastModified must be a real date or nothing (12/22). A third of this file used
// to say "modified right now" on every deploy, which teaches Google to ignore
// the dates that are real. Pages built from stories or game logs take the date
// of the newest one behind them; pages with no date of their own leave it out.
// Do not use file mtimes: on Vercel every file is stamped with the build's time.
const newestStory = (posts: PostMeta[]): Date | undefined =>
  posts.length ? new Date(posts.map(storyModifiedIso).reduce((a, b) => (a > b ? a : b))) : undefined;

const lastGameDate = (team: RecordTeam): string | undefined =>
  team.combos.flatMap((c) => c.games.map((g) => g.date)).sort().pop();

const dayOrNone = (day?: string): Date | undefined => (day ? new Date(toIso(day)) : undefined);

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  const storyDate = (slug: string) => newestStory(posts.filter((p) => p.slug === slug));
  const newestPost = newestStory(posts);
  const mlbTrackerDate = storyDate("mlb-uniform-tracker-2026");
  const nflTrackerDate = storyDate("nfl-uniform-tracker-2026");
  const jotdDate = dayOrNone(pickFor().entry?.date);
  const recordTeams = (["nfl", "nba", "nhl"] as RecordLeague[]).flatMap((league) => allRecordTeams(league));
  const recordsDate = dayOrNone(recordTeams.map((t) => lastGameDate(t) ?? "").sort().pop());

  // League and team filter views of /stories. Only the ones with enough posts
  // behind them get listed — see MIN_POSTS_TO_INDEX in lib/storyFilters. These
  // are linked from the nav on every page but were canonicalised away until
  // 2026-07-23, so none of them had ever been indexable.
  const filterUrls = [
    ...indexableLeagues().map(({ slug }) => ({
      url: `https://www.colorwaysports.com/stories?league=${slug}`,
      lastModified: newestStory(posts.filter((p) => p.league === slug)),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...indexableTeams().map(({ slug }) => ({
      url: `https://www.colorwaysports.com/stories?team=${slug}`,
      lastModified: newestStory(posts.filter((p) => p.teams?.includes(slug))),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];

  // The Wire: the feed itself plus every item's permanent URL.
  const news = getAllNewsMeta();
  const newsUrls = [
    {
      url: "https://www.colorwaysports.com/news",
      lastModified: news[0] ? new Date(news[0].at) : undefined,
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...news.map((item) => ({
      url: `https://www.colorwaysports.com/news/${item.slug}`,
      lastModified: new Date(item.at),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];

  const postUrls = posts.map((post) => ({
    url: `https://www.colorwaysports.com/stories/${post.slug}`,
    // updatedDate (else date) from frontmatter, same instant as the page's dateModified.
    lastModified: new Date(storyModifiedIso(post)),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  // Per-team MLB uniform calendars plus their hub page. Like the tool pages
  // below, these are not auto-collected — they're listed here so they get crawled.
  const teamUrls = [
    {
      url: "https://www.colorwaysports.com/mlb-tracker",
      lastModified: mlbTrackerDate,
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...allTeamKeys().map((team) => ({
      url: `https://www.colorwaysports.com/mlb-tracker/${team}`,
      lastModified: mlbTrackerDate,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    {
      url: "https://www.colorwaysports.com/nfl-tracker",
      lastModified: nflTrackerDate,
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    // Noindex team trackers stay out of the sitemap (lib/nflTrackerNoindex.ts).
    ...allNflTeamKeys().filter((team) => !isNoindexTestTeam(team)).map((team) => ({
      url: `https://www.colorwaysports.com/nfl-tracker/${team}`,
      lastModified: nflTrackerDate,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    {
      // Only the NBA and NHL hubs: their per-team calendars canonicalize to the
      // club's schedule story, and a sitemap should list canonical URLs only.
      url: "https://www.colorwaysports.com/nba-tracker",
      lastModified: dayOrNone(NBA_RECORDS_THROUGH),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/nhl-tracker",
      lastModified: dayOrNone(NHL_RECORDS_THROUGH),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
  ];

  // Author pages. Google's guidance is to make bylines crawlable and linked;
  // these are only reachable from post footers otherwise.
  const authorUrls = AUTHORS.map((a) => ({
    url: `https://www.colorwaysports.com/authors/${a.slug}`,
    lastModified: newestStory(posts.filter((p) => getAuthor(p.author).slug === a.slug)),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [
    {
      url: "https://www.colorwaysports.com",
      lastModified: newestPost,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: "https://www.colorwaysports.com/stories",
      lastModified: newestPost,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: "https://www.colorwaysports.com/team-kits",
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.colorwaysports.com/advertise",
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: "https://www.colorwaysports.com/about",
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.colorwaysports.com/contact",
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.colorwaysports.com/privacy-policy",
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: "https://www.colorwaysports.com/terms",
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: "https://www.colorwaysports.com/world-cup-rooting-guide",
      changeFrequency: "daily",
      priority: 0.8,
    },
    // Interactive tools are NOT auto-collected the way posts are, so every new tool
    // page has to be listed here by hand or it never gets crawled.
    {
      url: "https://www.colorwaysports.com/world-cup-fantasy-draft",
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: "https://www.colorwaysports.com/world-series-logo-grader",
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/nba-expansion-vote",
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/nba-expansion-draft",
      changeFrequency: "weekly",
      priority: 0.8,
    },
    // Logo quizzes (11/16): the hub plus one page per quiz.
    {
      url: "https://www.colorwaysports.com/quiz",
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/quiz/daily",
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...getAllQuizzes().map((q) => ({
      url: `https://www.colorwaysports.com/quiz/${q.slug}`,
      lastModified: new Date(q.published),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: "https://www.colorwaysports.com/trackers",
      changeFrequency: "daily",
      priority: 0.8,
    },
    // Uniform Records (site plan 11/16 item 6): the hub plus one page per NFL club.
    {
      url: "https://www.colorwaysports.com/uniform-records",
      lastModified: recordsDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...recordTeams.map((t) => ({
      url: `https://www.colorwaysports.com/uniform-records/${t.slug}`,
      lastModified: dayOrNone(lastGameDate(t)),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    // Game-by-game NBA / NHL uniform archive (12/7): the two league pages and one per club.
    ...(["nba", "nhl"] as const).flatMap((league) => [
      { url: `https://www.colorwaysports.com${ARCHIVE_BASE[league]}`, lastModified: dayOrNone(ARCHIVE_THROUGH[league]), changeFrequency: "daily" as const, priority: 0.8 },
      ...archiveTeams(league).map((t) => ({
        url: `https://www.colorwaysports.com${ARCHIVE_BASE[league]}/${t.slug}`,
        lastModified: dayOrNone(lastGameDate(t)),
        changeFrequency: "daily" as const,
        priority: 0.6,
      })),
    ]),
    {
      url: "https://www.colorwaysports.com/explained",
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/ask",
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.colorwaysports.com/courts-and-fields",
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: "https://www.colorwaysports.com/more-sports",
      changeFrequency: "daily",
      priority: 0.7,
    },
    {
      url: "https://www.colorwaysports.com/jersey-of-the-day",
      lastModified: jotdDate,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/jersey-of-the-day/archive",
      lastModified: jotdDate,
      changeFrequency: "daily",
      priority: 0.5,
    },
    // On This Day In Uniforms (12/7): today's page plus one page per stocked date.
    { url: "https://www.colorwaysports.com/on-this-day", changeFrequency: "daily" as const, priority: 0.6 },
    ...otdDates().map((mmdd) => ({
      url: `https://www.colorwaysports.com/on-this-day/${otdSlug(mmdd)}`,
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
    { url: "https://www.colorwaysports.com/editorial-standards", changeFrequency: "yearly" as const, priority: 0.4 },
    ...newsUrls,
    ...authorUrls,
    ...filterUrls,
    // League, division and conference pages (11/19): /nfl, /nfl/afc-west, /college-football/sec.
    ...LEAGUE_HUBS.map((h) => ({
      url: `https://www.colorwaysports.com${h.path}`,
      lastModified: newestStory(posts.filter((p) => p.league === h.storiesLeague)),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...TEAM_GROUPS.map((g) => ({
      url: `https://www.colorwaysports.com${LEAGUE_HUBS.find((h) => h.key === g.league)!.path}/${g.slug}`,
      lastModified: newestStory(groupStories(g, posts.length)),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    // Rooting Guide (11/20): the hub and the 32 NFL team pages. College pages
    // depend on this week's rankings, which a static sitemap cannot know, so
    // they are found through the hub instead.
    {
      url: "https://www.colorwaysports.com/rooting-guide",
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...(teamPageIds as string[])
      .filter((id) => id.startsWith("nfl:"))
      .map((id) => ({
        url: `https://www.colorwaysports.com/rooting-guide/nfl/${id.slice(4)}`,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    // Weekend + bowl hubs (12/2). A bowl game page joins only once both teams are set (noindex until then).
    { url: "https://www.colorwaysports.com/tonight", changeFrequency: "daily" as const, priority: 0.8 },
    { url: "https://www.colorwaysports.com/weekend", changeFrequency: "daily" as const, priority: 0.8 },
    { url: "https://www.colorwaysports.com/bowl-games", changeFrequency: "daily" as const, priority: 0.8 },
    ...getBowlGames().filter((g) => g.indexable).map((g) => ({ url: `https://www.colorwaysports.com/bowl-games/${g.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...teamUrls,
    ...postUrls,
  ];
}
