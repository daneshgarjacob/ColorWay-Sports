import { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/posts";
import { getAllNewsMeta } from "@/lib/news";
import { allTeamKeys } from "@/lib/mlbTrackerTeamIndex";
import { allNflTeamKeys } from "@/lib/nflTrackerTeamIndex";
import { isNoindexTestTeam } from "@/lib/nflTrackerNoindex";
import { winterTeamKeys } from "@/lib/winterTrackerIndex";
import { indexableLeagues, indexableTeams } from "@/lib/storyFilters";
import { AUTHORS } from "@/lib/authors";
import { getAllQuizzes } from "@/lib/quiz";
import { allRecordTeamSlugs } from "@/lib/uniformRecords";
import { ARCHIVE_BASE, archiveTeams } from "@/lib/uniformArchive";
import { browsePaths } from "@/lib/browse";
import teamPageIds from "@/content/data/team-page-ids.json";
import { getBowlGames } from "@/lib/bowlGames";
import { storyModifiedIso } from "@/lib/articleMeta";
import { otdDates, otdSlug } from "@/lib/onThisDay";

// Built once per deploy and served from the CDN. Without this the sitemap was
// rendered on demand for every crawler hit, re-parsing all posts each time.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();

  // League and team filter views of /stories. Only the ones with enough posts
  // behind them get listed — see MIN_POSTS_TO_INDEX in lib/storyFilters. These
  // are linked from the nav on every page but were canonicalised away until
  // 2026-07-23, so none of them had ever been indexable.
  const filterUrls = [
    ...indexableLeagues().map(({ slug }) => ({
      url: `https://www.colorwaysports.com/stories?league=${slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...indexableTeams().map(({ slug }) => ({
      url: `https://www.colorwaysports.com/stories?team=${slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];

  // The Wire: the feed itself plus every item's permanent URL.
  const news = getAllNewsMeta();
  const newsUrls = [
    {
      url: "https://www.colorwaysports.com/news",
      lastModified: news[0] ? new Date(news[0].at) : new Date(),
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
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...allTeamKeys().map((team) => ({
      url: `https://www.colorwaysports.com/mlb-tracker/${team}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    {
      url: "https://www.colorwaysports.com/nfl-tracker",
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    // Noindex team trackers stay out of the sitemap (lib/nflTrackerNoindex.ts).
    ...allNflTeamKeys().filter((team) => !isNoindexTestTeam(team)).map((team) => ({
      url: `https://www.colorwaysports.com/nfl-tracker/${team}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    {
      url: "https://www.colorwaysports.com/nba-tracker",
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...winterTeamKeys("nba").map((team) => ({
      url: `https://www.colorwaysports.com/nba-tracker/${team}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    {
      url: "https://www.colorwaysports.com/nhl-tracker",
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...winterTeamKeys("nhl").map((team) => ({
      url: `https://www.colorwaysports.com/nhl-tracker/${team}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];

  // Author pages. Google's guidance is to make bylines crawlable and linked;
  // these are only reachable from post footers otherwise.
  const authorUrls = AUTHORS.map((a) => ({
    url: `https://www.colorwaysports.com/authors/${a.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [
    {
      url: "https://www.colorwaysports.com",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: "https://www.colorwaysports.com/stories",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: "https://www.colorwaysports.com/team-kits",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.colorwaysports.com/advertise",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: "https://www.colorwaysports.com/about",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.colorwaysports.com/contact",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.colorwaysports.com/privacy-policy",
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: "https://www.colorwaysports.com/terms",
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: "https://www.colorwaysports.com/world-cup-rooting-guide",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    // Interactive tools are NOT auto-collected the way posts are, so every new tool
    // page has to be listed here by hand or it never gets crawled.
    {
      url: "https://www.colorwaysports.com/world-cup-fantasy-draft",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: "https://www.colorwaysports.com/world-series-logo-grader",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/nba-expansion-vote",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/nba-expansion-draft",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    // Logo quizzes (11/16): the hub plus one page per quiz.
    {
      url: "https://www.colorwaysports.com/quiz",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/quiz/daily",
      lastModified: new Date(),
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
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    // Uniform Records (site plan 11/16 item 6): the hub plus one page per NFL club.
    {
      url: "https://www.colorwaysports.com/uniform-records",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...allRecordTeamSlugs().map((slug) => ({
      url: `https://www.colorwaysports.com/uniform-records/${slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    // Game-by-game NBA / NHL uniform archive (12/7): the two league pages and one per club.
    ...(["nba", "nhl"] as const).flatMap((league) => [
      { url: `https://www.colorwaysports.com${ARCHIVE_BASE[league]}`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.8 },
      ...archiveTeams(league).map((t) => ({
        url: `https://www.colorwaysports.com${ARCHIVE_BASE[league]}/${t.slug}`,
        lastModified: new Date(),
        changeFrequency: "daily" as const,
        priority: 0.6,
      })),
    ]),
    {
      url: "https://www.colorwaysports.com/explained",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/ask",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.colorwaysports.com/courts-and-fields",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: "https://www.colorwaysports.com/more-sports",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.7,
    },
    {
      url: "https://www.colorwaysports.com/jersey-of-the-day",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: "https://www.colorwaysports.com/jersey-of-the-day/archive",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.5,
    },
    // On This Day In Uniforms (12/7): today's page plus one page per stocked date.
    { url: "https://www.colorwaysports.com/on-this-day", lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.6 },
    ...otdDates().map((mmdd) => ({
      url: `https://www.colorwaysports.com/on-this-day/${otdSlug(mmdd)}`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
    { url: "https://www.colorwaysports.com/editorial-standards", lastModified: new Date(), changeFrequency: "yearly" as const, priority: 0.4 },
    ...newsUrls,
    ...authorUrls,
    ...filterUrls,
    // League, division and conference pages (11/19): /nfl, /nfl/afc-west, /college-football/sec.
    ...browsePaths().map((p) => ({
      url: `https://www.colorwaysports.com${p}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    // Rooting Guide (11/20): the hub and the 32 NFL team pages. College pages
    // depend on this week's rankings, which a static sitemap cannot know, so
    // they are found through the hub instead.
    {
      url: "https://www.colorwaysports.com/rooting-guide",
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...(teamPageIds as string[])
      .filter((id) => id.startsWith("nfl:"))
      .map((id) => ({
        url: `https://www.colorwaysports.com/rooting-guide/nfl/${id.slice(4)}`,
        lastModified: new Date(),
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    // Weekend + bowl hubs (12/2). A bowl game page joins only once both teams are set (noindex until then).
    { url: "https://www.colorwaysports.com/weekend", lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.8 },
    { url: "https://www.colorwaysports.com/bowl-games", lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.8 },
    ...getBowlGames().filter((g) => g.indexable).map((g) => ({ url: `https://www.colorwaysports.com/bowl-games/${g.slug}`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.7 })),
    ...teamUrls,
    ...postUrls,
  ];
}
