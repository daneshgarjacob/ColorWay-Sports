import { ARTICLE_ROW, ARTICLE_COL } from "@/lib/articleColumn";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TwitterEmbed from "@/components/TwitterEmbed";
import SponsorStrip from "@/components/SponsorStrip";
import { revalidateForSponsors, sponsorForPost } from "@/lib/sponsors";
import InstagramEmbed from "@/components/InstagramEmbed";
import InlineNewsletter from "@/components/InlineNewsletter";
import TeamAlertSignup from "@/components/TeamAlertSignup";
import RelatedStories from "@/components/RelatedStories";
import PreferredSourceCard from "@/components/PreferredSourceCard";
import StorySidebar from "@/components/StorySidebar";
import ReadingProgress from "@/components/ReadingProgress";
import ImageZoom from "@/components/ImageZoom";
import BracketVote from "@/components/BracketVote";
import FavoriteVote from "@/components/FavoriteVote";
import { allRecordTeams } from "@/lib/uniformRecords";
import TrackerJumpNav, { type JumpNavItem } from "@/components/TrackerJumpNav";
import TrackerSearch from "@/components/TrackerSearch";
import TrackerTeamIndex from "@/components/TrackerTeamIndex";
import TrackerToolbar from "@/components/TrackerToolbar";
import TeamQuickLinks from "@/components/TeamQuickLinks";
import TeamMoreBlock from "@/components/TeamMoreBlock";
import TeamHubLink from "@/components/TeamHubLink";
import { teamHubsForTags } from "@/lib/myTeams";
import TeamUniformAlerts from "@/components/TeamUniformAlerts";
import { TEAM_ALERTS_LIVE, teamAlertId } from "@/lib/teamAlerts";
import { buildTeamMoreLinks, opponentScheduleLink } from "@/lib/teamMoreLinks";
import ExplainedRail from "@/components/ExplainedRail";
import AskColorWayCta from "@/components/AskColorWayCta";
import { isExplained, relatedExplained } from "@/lib/explained";
import { buildTeamQuickLinks, resolveTeamQuickLinks } from "@/lib/teamQuickLinks";
import { buildMlbTeamIndex } from "@/lib/mlbTrackerTeamIndex";
import TeamWoreLastNight from "@/components/TeamWoreLastNight";
import { getTeamLatestFromTracker, teamWearQuestions } from "@/lib/mlbTeamLatest";
import TeamWearBox from "@/components/TeamWearBox";
import Breadcrumbs from "@/components/browse/Breadcrumbs";
import { groupPath, hubByKey, locateTag } from "@/lib/teamGroups";
import WinterCalendarGrid from "@/components/WinterCalendarGrid";
import { buildWinterIndex } from "@/lib/winterTrackerIndex";
import NflWeekBoard from "@/components/NflWeekBoard";
import { buildNflWeekSlate, nflWeekAnswers } from "@/lib/nflWeekSlate";
import { getNflLatestFromTracker, nflComboSentence, nflWearQuestions } from "@/lib/nflTeamLatest";
import { buildNflTeamIndex } from "@/lib/nflTrackerTeamIndex";
import { buildCollegeWear, buildMlbWear, buildNflWear, normQuestion } from "@/lib/teamWearAnswers";
import { gameDayForPost, revalidatePageWithin } from "@/lib/gameDayTitle";
import UpNext from "@/components/UpNext";
import { getNbaTeamNext } from "@/lib/nbaTonight";
import { leagueColor } from "@/lib/leagueColors";
import { HomeAwayChart, HomeRatioChart, FullSeasonChart, TotalAppearancesChart } from "@/components/LakersCharts";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostBySlug, getAllPosts, getRelatedPosts, trimLogSections } from "@/lib/posts";
import AuthorBio from "@/components/AuthorBio";
import FollowCard from "@/components/FollowCard";
import { addNflGameDays, nflGridEnd } from "@/lib/nflGridGameDays";
import UniformLogBox from "@/components/UniformLogBox";
import UniformRecordCard from "@/components/UniformRecordCard";
import { NflThisWeekStrip, WinterThisWeekStrip } from "@/components/ThisWeekStrip";
import {
  nbaNextRecord,
  nflNextRecord,
  nflThisWeek,
  uniformRecordCard,
  winterThisWeek,
} from "@/lib/scheduleExtras";
import { mlbEtToday } from "@/lib/mlbConfirmed";
import { nflUniformLog, winterUniformLog } from "@/lib/uniformLog";
import { getAuthor } from "@/lib/authors";
import { articleAuthorSchema, imageObjects, PUBLISHER_SCHEMA, storyImages, storyModifiedIso, storyPublishedIso } from "@/lib/articleMeta";
import CyberWeekLine from "@/components/CyberWeekLine";
import { AFFILIATE_DISCLOSURE, addBreakingtLine, addHomageLine, addScheduleShopLinks, addShopListLinks, teamFromTitle } from "@/lib/affiliates";
import type { Metadata } from "next";

export function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

// Share image: the post's own cover when it is a format link previews can show
// (JPG/PNG/WebP); otherwise the generated title card at ./og-card.
function shareImage(slug: string, cover?: string): string {
  if (cover && cover.startsWith("/") && /\.(jpe?g|png|webp)$/i.test(cover)) return cover;
  return `/stories/${slug}/og-card`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return { title: "Story Not Found | ColorWay Sports" };
  }

  // Team schedule posts answer "what are the <team> wearing today" in the
  // title and snippet on game days (lib/gameDayTitle.ts); every other day, and
  // every other post, keeps its normal title.
  const { gameDay, revalidate } = gameDayForPost(post, new Date());
  await revalidatePageWithin(revalidate);

  return {
    title: gameDay && !gameDay.descriptionOnly ? gameDay.title : `${post.title} | ColorWay Sports`,
    description: gameDay ? gameDay.description : post.excerpt,
    alternates: {
      canonical: `https://www.colorwaysports.com/stories/${slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      siteName: "ColorWay Sports",
      type: "article",
      images: [shareImage(slug, post.coverImage)],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [shareImage(slug, post.coverImage)],
    },
  };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const publishedIso = storyPublishedIso(post);
  const modifiedIso = storyModifiedIso(post);

  const author = getAuthor(post.author);

  // Log-style trackers render only their most recent sections here. The full
  // markdown still feeds the team calendars and homepage — see trimLogSections.
  const view = trimLogSections(post);

  const articleSchema: Record<string, unknown> = {
    "@type": "NewsArticle",
    headline: post.title,
    description: post.excerpt,
    datePublished: publishedIso,
    dateModified: modifiedIso,
    author: articleAuthorSchema(author),
    publisher: PUBLISHER_SCHEMA,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://www.colorwaysports.com/stories/${slug}`,
    },
    // Every story carries a large image (Discover): the photo cover, else the
    // share card its og:image already uses. See lib/articleMeta.ts.
    image: imageObjects(storyImages(post)),
  };

  // MLB team schedule posts get a live "what did they wear last night" block
  // sourced from the daily tracker. These are the pages that actually rank for
  // "what are the <team> wearing", so the freshness belongs here rather than on
  // the league-wide tracker. Only loads the tracker for those slugs.
  const isMlbSchedulePost =
    post.league === "mlb" && /-uniform-schedule-2026$/.test(slug);
  const trackerPost = isMlbSchedulePost
    ? await getPostBySlug("mlb-uniform-tracker-2026")
    : null;
  const teamLatest = trackerPost
    ? getTeamLatestFromTracker(trackerPost.contentHtml, slug)
    : null;

  // Same idea for football: NFL schedule posts open with the helmet, jersey and
  // pants from the club's last played game, read off the NFL uniform tracker.
  const nflTeam =
    post.league === "nfl" && /-uniform-schedule-2026$/.test(slug)
      ? buildNflTeamIndex().find((t) => t.scheduleSlug === slug)
      : undefined;
  const nflTracker = nflTeam ? await getPostBySlug("nfl-uniform-tracker-2026") : null;
  const nflLatest =
    nflTeam && nflTracker ? getNflLatestFromTracker(nflTracker.contentHtml, nflTeam.name) : null;
  // Two things to read next, right under the answer: the club's win-loss in
  // each uniform, and every uniform's record league-wide (Jake 11/27).
  const nflRecordTeam = nflTeam ? allRecordTeams("nfl").find((t) => t.name === nflTeam.name && t.combos.length > 0) : undefined;
  const nflExtraLinks = nflTeam
    ? [
        ...(nflRecordTeam
          ? [{ href: `/uniform-records/${nflRecordTeam.slug}`, label: `The ${nflTeam.name.split(" ").slice(-1)[0]}' Record In Every Uniform This Season` }]
          : []),
        { href: "/stories/nfl-uniforms-undefeated-and-winless-2026", label: "The NFL Uniforms That Have Not Lost In 2026" },
      ]
    : [];

  // NBA/NHL schedule posts carry the club's month-by-month calendar (Jake 11/4:
  // fans search "uniform schedule", so the calendar lives here, not only on
  // the /nba-tracker and /nhl-tracker pages, which now point Google here).
  const winterTeam =
    (post.league === "nba" || post.league === "nhl") && slug.endsWith("-uniform-schedule-2026-27")
      ? buildWinterIndex().find((t) => t.scheduleSlug === slug)
      : undefined;
  // Jake 11/5: the calendar sits right under the game-by-game table, not at
  // the bottom of the page, so split the body at the next section.
  const split = winterTeam ? view.contentHtml.search(/<h2[^>]*>\s*(More [^<]*Coverage|Frequently Asked Questions)/) : -1;
  const bodyTop = split > 0 ? view.contentHtml.slice(0, split) : view.contentHtml;
  const bodyRest = split > 0 ? view.contentHtml.slice(split) : "";

  // Affiliate lines (lib/affiliates.ts, Jake 11/5): one small "Shop the ..."
  // link per jersey on team schedule posts, one HOMAGE line on the throwback
  // posts it fits. Added at render time so one switch turns them off; the
  // FAQ and coverage section (bodyRest) stays link-free.
  const shopTeam = nflTeam
    ? { team: nflTeam.name, nickname: nflTeam.nickname }
    : winterTeam
      ? { team: winterTeam.name, nickname: winterTeam.nickname }
      : isMlbSchedulePost
        ? teamFromTitle(post.title)
        : null;
  const mainHtml = nflTeam ? addNflGameDays(view.contentHtml, nflTeam.nickname) : bodyTop;
  const shop = shopTeam
    ? addScheduleShopLinks(mainHtml, { slug, league: post.league ?? "", ...shopTeam })
    : { html: mainHtml, added: 0 };
  const homage = addHomageLine(shop.html, slug);
  // Gift guides (SHOP_LIST_POSTS): one line per pick, nothing elsewhere.
  const giftShop = addShopListLinks(homage.html, slug);
  // BreakingT (BREAKINGT_POSTS): one line on matching news/history posts, never next to a HOMAGE line.
  const breakingt = homage.added ? { html: giftShop.html, added: 0 } : addBreakingtLine(giftShop.html, slug);
  const articleHtml = breakingt.html;
  const hasAffiliateLinks = shop.added + homage.added + giftShop.added + breakingt.added > 0;

  // "Today" is the render date. Most posts render only on deploy; team schedule
  // posts also re-render around game days (see revalidatePageWithin below).
  const now = new Date();
  const nflWear = nflTeam ? buildNflWear(nflTeam, nflLatest, now) : null;
  // NBA team schedule posts: next game, both jerseys, our grade, link to the opponent's page.
  const nbaFull = (j: string) => ({ Association: "Association Edition (White)", Icon: "Icon Edition", Statement: "Statement Edition", Classic: "Classic Edition", Specter: "Specter Edition" } as Record<string, string>)[j] ?? j;
  const nbaNext = post.league === "nba" && slug.endsWith("-uniform-schedule-2026-27") ? getNbaTeamNext(slug, now) : null;
  // The jersey's colors, read from the post's own Uniform Closet cards (Lakers Icon = gold).
  const nbaSwatch = (j: string) => {
    if (j === "Association") return { bg: "#ffffff", fg: "#0b0b0f" };
    const html = post.contentHtml.slice(Math.max(0, post.contentHtml.indexOf("Uniform Closet for")));
    const m = html.match(new RegExp(`<div style="background: (#[0-9A-Fa-f]{3,6}); color: (#[0-9A-Fa-f]{3,6});[^"]*"><div[^>]*>${nbaFull(j)}</div>`));
    return m ? { bg: m[1], fg: m[2] } : undefined;
  };

  // Game days: same window as the <title>. Re-rendering on that schedule is
  // what keeps the title, this heading and the "this week" box current
  // between deploys.
  const { gameDay, revalidate: gameDayTtl } = gameDayForPost(post, now);
  await revalidatePageWithin(gameDayTtl);
  await revalidateForSponsors(slug, now);
  // The NFL box keeps its design; on game days its heading asks the question
  // the way people search it ("What Are the Packers Wearing Today?"), but only
  // when the box is showing that same game.
  if (
    nflWear?.headline &&
    gameDay?.week !== undefined &&
    nflWear.headline.detail.startsWith(`Week ${gameDay.week} ·`)
  ) {
    nflWear.headline = { ...nflWear.headline, question: gameDay.question };
  }

  // College football schedule posts read their own week-by-week grid, where a
  // star marks a look confirmed from the game.
  const collegeTeam =
    post.league === "college" && /-uniform-schedule-2026$/.test(slug)
      ? post.title.split(" Uniform Schedule")[0]
      : null;
  const collegeWear = collegeTeam ? buildCollegeWear(collegeTeam, post.contentHtml, now) : null;

  const mlbWear =
    isMlbSchedulePost && teamLatest ? buildMlbWear(teamLatest.team, post.contentHtml, now) : [];

  // The league hub gets the whole week's slate, built from the 32 team grids.
  const nflWeekSlate = slug === "nfl-uniform-schedule-2026" ? buildNflWeekSlate(now) : null;
  const nflWeekQa = nflWeekSlate && nflWeekSlate.games.length > 0 ? nflWeekAnswers(nflWeekSlate) : [];

  const graph: Record<string, unknown>[] = [articleSchema];

  const qa = (name: string, text: string) => ({
    "@type": "Question",
    name,
    acceptedAnswer: { "@type": "Answer", text },
  });

  // The live boxes visibly ask and answer these phrasings, so they get FAQ
  // schema. Schema only claims questions the page actually answers on screen.
  // Everything goes into ONE FAQPage; Google expects a single one per page.
  const liveEntities: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  const addLive = (q: string, a: string) => {
    if (seen.has(normQuestion(q))) return;
    seen.add(normQuestion(q));
    liveEntities.push(qa(q, a));
  };

  if (teamLatest?.latest) {
    // Same tense split as the visible block: a game being played today is
    // answered in the present, so the schema never claims a game in progress
    // happened last night.
    const isToday = teamLatest.latestIsToday;
    const q = teamWearQuestions(teamLatest.team, isToday);
    const g = teamLatest.latest;
    const place = g.home ? "at home" : "on the road";
    const answer = g.uniform
      ? isToday
        ? `Tonight, ${g.month} ${g.date}, the ${teamLatest.team} are wearing the ${g.uniform} ${place} ${g.opp}.`
        : `On ${g.month} ${g.date} the ${teamLatest.team} wore the ${g.uniform} ${place} ${g.opp}.`
      : isToday
        ? `The ${teamLatest.team} are playing ${g.opp} tonight, ${g.month} ${g.date}.`
        : `The ${teamLatest.team} last played ${g.opp} on ${g.month} ${g.date}.`;
    addLive(q.lastNight, answer);
    addLive(q.were, answer);
    addLive(
      q.tonight,
      `The ${teamLatest.team} uniform schedule on this page maps every jersey they run and when, so you can call ${isToday ? "tomorrow" : "tonight"}'s look before first pitch. ${isToday ? "Tonight's logged game is" : "Their most recent logged game was"} ${g.month} ${g.date}${g.uniform ? `, in the ${g.uniform}` : ""}.`,
    );
  }
  for (const { q, a } of [...mlbWear, ...(nflWear?.answers ?? []), ...(collegeWear?.answers ?? []), ...nflWeekQa]) {
    addLive(q, a);
  }

  // A static FAQ question that the live box now answers with real data is
  // dropped from the schema, so Google never sees two answers to one question.
  const faqEntities = [
    ...liveEntities,
    ...(post.faqs ?? []).filter((f) => !seen.has(normQuestion(f.question))).map((f) => qa(f.question, f.answer)),
  ];

  if (faqEntities.length > 0) {
    graph.push({ "@type": "FAQPage", mainEntity: faqEntities });
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  // Long tracker posts (8+ "Match N" / "Game N" sections) get a sticky jump nav.
  const matchHeadings = view.headings.filter(
    (h) => h.level === 2 && /^(Match|Game)\s+\d+/i.test(h.text)
  );
  let jumpItems: JumpNavItem[] =
    matchHeadings.length >= 8
      ? matchHeadings.map((h) => {
          const m = h.text.match(/^Match\s+(\d+)/i);
          return {
            id: h.id,
            label: h.text,
            group:
              slug === "world-cup-2026-jersey-tracker" && m
                ? wc2026Round(parseInt(m[1], 10))
                : undefined,
          };
        })
      : [];

  // MLB daily tracker: games are h3 "Away at Home" headings grouped under day h2s
  // ("Friday, July 10"), so build the jump nav from those instead.
  if (slug === "mlb-uniform-tracker-2026") {
    const gameItems: JumpNavItem[] = [];
    let day: string | undefined;
    for (const h of view.headings) {
      if (h.level === 2) {
        day = /^[A-Z][a-z]+, \w+ \d+/.test(h.text) ? h.text : undefined;
      } else if (h.level === 3 && day && / at /.test(h.text)) {
        gameItems.push({ id: h.id, label: h.text, group: day });
      }
    }
    if (gameItems.length >= 8) jumpItems = gameItems;
  }
  const jumpNavIsGames = slug === "mlb-uniform-tracker-2026";
  // The story page renders only the most recent log days (trimLogSections), so
  // the "Find a team on this page" control only offers games that are actually
  // on the page; the rest live on each team's /mlb-tracker calendar.
  const onPage = new Set(view.headings.map((h) => h.id));
  const teamIndex =
    slug === "mlb-uniform-tracker-2026"
      ? buildMlbTeamIndex(post.contentHtml).map((t) => ({
          ...t,
          games: t.games.filter((g) => onPage.has(g.id)),
        }))
      : null;

  // The club this story is about gets its schedule + calendar shortcuts right
  // under the hero. Only for single-team posts — a league roundup tagged with a
  // dozen clubs has no single "their page" to point at. Self-links are dropped so
  // a schedule post never offers a button back to itself.
  const storyTeams = post.teams ?? [];
  // Jake 11/21: one tap from any story to each team's hub page, right under the
  // byline. Roundups tagged with five or more clubs skip it: a wall of chips
  // above the story is noise, and those readers are not after one team.
  const allHubs = teamHubsForTags(storyTeams, post.league);
  const teamHubs = allHubs.length <= 4 ? allHubs : [];
  const quickLinkTeams = (
    storyTeams.length === 1
      ? resolveTeamQuickLinks(buildTeamQuickLinks(), { team: storyTeams[0] })
      : []
  )
    .map((t) => ({ ...t, links: t.links.filter((l) => l.href !== `/stories/${slug}`) }))
    .filter((t) => t.links.length > 0);

  // Schedule posts are where most readers land from Google, once, for one team.
  // Their signup promises that team by name and tags the subscriber with it
  // (utm_campaign) so a team segment can be built in beehiiv later.
  const scheduleTeam =
    /-uniform-schedule-/.test(slug) && storyTeams.length >= 1
      ? post.title.match(/^(.+?) (?:Uniform Schedule|Uniform & Jersey|Jersey & Uniform|Jersey Schedule|Jerseys)/)?.[1] ?? null
      : null;
  const teamSignup = scheduleTeam && (
    <InlineNewsletter
      eyebrow={`${scheduleTeam} Uniforms, Every Week`}
      heading={`Know what ${
        post.league === "college" || post.league === "cbb" ? `${scheduleTeam} wears` : `the ${scheduleTeam} wear`
      } before ${
        { mlb: "first pitch", nba: "tip-off", cbb: "tip-off", nhl: "puck drop" }[post.league ?? ""] ?? "kickoff"
      }.`}
      body="Every Sunday morning: this week's looks, the new reveals and the throwback dates, in one free email."
      team={storyTeams[0]}
    />
  );

  // NFL/NBA/NHL team posts ask for that signup right after the full schedule
  // instead of at the bottom. NFL splits the body after the week grid. NBA/NHL
  // already split after the game table for the calendar, so it follows that.
  const gridEnd = nflTeam && scheduleTeam ? nflGridEnd(articleHtml) : -1;
  const articleTop = gridEnd > 0 ? articleHtml.slice(0, gridEnd) : articleHtml;
  const articleAfterGrid = gridEnd > 0 ? articleHtml.slice(gridEnd) : "";
  const signupMoved = gridEnd > 0 || Boolean(winterTeam && scheduleTeam && bodyRest);

  // Both indexes were already built above for this post, so this is only counting.
  const uniformLog = nflTeam ? nflUniformLog(nflTeam) : winterTeam ? winterUniformLog(winterTeam) : null;

  // Record in every uniform + "This Week" strip (Jake 12/2). Both read the
  // /uniform-records data files and the existing schedule indexes; a team with
  // no data gets nothing (lib/scheduleExtras.ts).
  const recordCard = nflTeam
    ? uniformRecordCard("nfl", nflTeam.name)
    : winterTeam
      ? uniformRecordCard(winterTeam.league, winterTeam.name)
      : null;
  const nflNextRec =
    nflTeam && nflWear?.headline
      ? nflNextRecord(
          nflTeam.name,
          nflTeam.nickname,
          nflWear.headline.uniform,
          Number(/Week (\d+)/.exec(nflWear.headline.detail)?.[1] ?? 0),
        )
      : null;
  const nflWeekStrip = nflTeam ? nflThisWeek(nflTeam, now) : null;
  const winterWeek = winterTeam ? winterThisWeek(winterTeam, now) : null;
  const nbaNextDate = winterTeam?.games.find((g) => g.date >= mlbEtToday(now))?.date ?? "";
  const nbaNextRec =
    nbaNext && winterTeam ? nbaNextRecord(winterTeam.name, winterTeam.nickname, nbaNext.jersey, nbaNextDate, winterTeam) : null;

  // "More For Your Team" (plan 11/16 item 2): team schedule posts close with
  // the next opponent, the rival, the team's why story and the league tracker.
  // The calendar is skipped: these posts already carry it.
  const teamMore =
    /-uniform-schedule-2026(-27)?$/.test(slug) &&
    ["nfl", "nba", "nhl", "college"].includes(post.league ?? "") &&
    storyTeams.length >= 1
      ? buildTeamMoreLinks(storyTeams[0], { now, exclude: [`/stories/${slug}`], skipCalendar: true })
      : null;

  // Team Alerts (Jake 11/16), behind TEAM_ALERTS_LIVE (off by default): the
  // per-game signup sits right above "More For [Team] Fans" and replaces the
  // lower Sunday-email team signup (after the grid, or at the bottom), so the
  // page keeps two forms: the slim one under the this-week box and this one.
  const alertId = scheduleTeam ? teamAlertId(post.league, storyTeams[0]) : null;
  const teamAlerts =
    TEAM_ALERTS_LIVE && alertId && scheduleTeam ? (
      <TeamUniformAlerts pageTeam={{ id: alertId, name: scheduleTeam, nickname: teamMore?.short }} />
    ) : null;

  // "More Explained" (plan 11/16 item 4): three related why stories.
  const explainedRail = isExplained(post) ? relatedExplained(post, 3) : [];
  const railSlugs = new Set(explainedRail.map((p) => p.slug));

  const relatedPosts = getRelatedPosts(slug, {
    league: post.league,
    teams: post.teams,
    category: post.category,
    limit: 3 + railSlugs.size,
  })
    .filter((p) => !railSlugs.has(p.slug))
    .slice(0, 3);
  const upNextPost = relatedPosts[0];

  // One team email signup per schedule post. Clarity 11/19: under the this-week
  // box it landed ~1,000px down on phones, right where Mediavine's floating
  // video player and the sticky ad sit, and a reader sat 30 seconds with the
  // player over the field. So when a this-week box renders, the signup goes
  // inside it, straight after the headline answer and before the FAQ list.
  const alertSignup =
    scheduleTeam && storyTeams[0]
      ? (embedded: boolean) => (
          <TeamAlertSignup
            team={storyTeams[0]}
            who={post.league === "college" || post.league === "cbb" ? `${scheduleTeam}'s` : `the ${scheduleTeam}'`}
            accent={nflTeam?.color ?? "#0025CC"}
            embedded={embedded}
          />
        )
      : null;
  // Exactly one box carries it, the first that renders.
  const signupBox: "nfl" | "nba" | "college" | null = !alertSignup
    ? null
    : nflTeam && nflWear && (nflWear.headline || nflLatest)
      ? "nfl"
      : nbaNext
        ? "nba"
        : collegeTeam && collegeWear && (collegeWear.headline || collegeWear.last)
          ? "college"
          : null;
  const alertSignupInBox = signupBox !== null;
  // "Next Opponent" link inside the this-week box (Clarity 11/19: readers who
  // go on to a second page mostly open the opponent's schedule). Resolved from
  // the same game the box shows; nothing renders when that team has no post.
  const nextOpp = (league: string, opponent: string | undefined, college = false) => {
    const o = opponent ? opponentScheduleLink(league, opponent) : null;
    if (!o || o.href === `/stories/${slug}`) return null;
    return { href: o.href, label: college ? `See What ${o.name} Is Wearing` : `See What The ${o.name} Are Wearing` };
  };
  // League › Division › Team on team schedule posts (11/19). It takes the
  // place of the "All Stories" link and the league label in the same one-line
  // row, so nothing below it moves.
  const crumbAt = scheduleTeam && storyTeams[0] ? locateTag(storyTeams[0]) : undefined;
  const crumbHub = crumbAt?.team ? hubByKey(crumbAt.league) : undefined;
  const crumbs =
    crumbAt?.team && crumbHub
      ? [
          post.league === "cbb"
            ? { label: "College Basketball", short: "College", href: "/stories?league=cbb" }
            : { label: crumbHub.name, short: crumbHub.navLabel, href: crumbHub.path },
          ...(crumbAt.group ? [{ label: crumbAt.group.name, href: groupPath(crumbAt.group) }] : []),
          { label: scheduleTeam!, href: `/teams/${crumbAt.league}/${crumbAt.team}` },
        ]
      : null;
  const boxSignup = (box: typeof signupBox) => (alertSignup && signupBox === box ? alertSignup(true) : null);

  return (
    <>
      <ReadingProgress />
      <ImageZoom />
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Editorial hero */}
      <div className="w-full py-8 sm:py-10 border-b border-black/5">
        <div className={ARTICLE_ROW}>
        <div className={ARTICLE_COL}>
          <div className="flex items-center justify-between mb-4">
            {crumbs ? (
              <Breadcrumbs crumbs={crumbs} className="text-sm leading-5" />
            ) : (
              <>
                <Link prefetch={false}
                  href="/stories"
                  className="text-sm text-black/60 hover:text-black transition-colors"
                >
                  &larr; All Stories
                </Link>
                <span className="text-xs text-black/70 font-semibold uppercase tracking-widest">
                  {post.category}
                </span>
              </>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-extrabold text-black leading-[1.1] tracking-tight">
            {post.title}
          </h1>
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="text-black/70 text-sm">
              By{" "}
              <Link prefetch={false}
                href={`/authors/${author.slug}`}
                className="font-semibold text-black hover:text-orange transition-colors"
              >
                {author.name}
              </Link>
            </span>
            <span className="text-black/30">·</span>
            <time className="text-black/50 text-sm">
              {post.updatedDate ? "Updated " : ""}
              {new Date((post.updatedDate || post.date) + "T12:00:00").toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </time>
          </div>
          {teamHubs.length > 0 && (
            <nav aria-label="Team Hubs" className="flex flex-wrap gap-2 mt-4">
              {teamHubs.map((h) => (
                <TeamHubLink
                  key={h.id}
                  teamId={h.id}
                  placement="story"
                  className="inline-flex items-center gap-2 min-h-[44px] max-w-full pl-2.5 pr-3.5 rounded-full border border-black/15 bg-white font-display font-extrabold text-[15px] text-black hover:border-black/40 hover:text-orange transition-colors"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={h.logo} alt="" width={24} height={24} className="w-6 h-6 object-contain shrink-0" />
                  <span className="truncate">{`${h.nickname} Hub`}</span>
                  <span aria-hidden className="text-black/40">&rarr;</span>
                </TeamHubLink>
              ))}
            </nav>
          )}
          {post.league === "nfl" && /-uniform-schedule-2026$/.test(slug) && slug !== "nfl-uniform-schedule-2026" && (
            <CyberWeekLine className="mt-4" />
          )}
          {(() => {
            const sponsor = sponsorForPost(post.slug);
            return sponsor ? <SponsorStrip sponsor={sponsor} /> : null;
          })()}
          {post.coverCredit && (
            <p className="mt-2 text-xs text-black/50">
              Cover photo:{" "}
              <a href={post.coverCredit.url} rel="nofollow noopener" target="_blank" className="underline hover:text-black">
                {post.coverCredit.author}
              </a>
              {" / "}
              {post.coverCredit.licenseUrl ? (
                <a href={post.coverCredit.licenseUrl} rel="nofollow noopener" target="_blank" className="underline hover:text-black">
                  {post.coverCredit.license}
                </a>
              ) : (
                post.coverCredit.license
              )}
              {post.coverCredit2 && (
                <>
                  {"; "}
                  <a href={post.coverCredit2.url} rel="nofollow noopener" target="_blank" className="underline hover:text-black">
                    {post.coverCredit2.author}
                  </a>
                  {" / "}
                  {post.coverCredit2.licenseUrl ? (
                    <a href={post.coverCredit2.licenseUrl} rel="nofollow noopener" target="_blank" className="underline hover:text-black">
                      {post.coverCredit2.license}
                    </a>
                  ) : (
                    post.coverCredit2.license
                  )}
                </>
              )}
            </p>
          )}
        </div>
        </div>
      </div>

      {/* NFL / MLB / NHL trackers only: jump to the newest week or day, plus
          a row of team chips to each club's calendar. Renders nothing elsewhere. */}
      <TrackerToolbar slug={slug} headings={view.headings} />

      {teamLatest?.latest && (
        <TeamWoreLastNight data={teamLatest} accent={leagueColor(post.category)} answers={mlbWear} />
      )}

      {nflTeam && nflWear && (
        <TeamWearBox
          accent={nflTeam.color}
          badge={
            nflLatest
              ? `Updated every game · ${nflLatest.logged} ${nflLatest.logged === 1 ? "game" : "games"} logged`
              : "Updated every game"
          }
          headline={nflWear.headline}
          lastGame={
            nflLatest && {
              eyebrow: `Last game · ${nflLatest.day} · ${nflLatest.home ? "vs" : "at"} ${nflLatest.opponent.split(" ").slice(-1)[0]}`,
              sentence: `The ${nflLatest.nickname} wore ${nflComboSentence(nflLatest)}`,
              // No photo here: the box's picture is this week's jersey, and a
              // second jersey under it read as the upcoming one (Jake 11/4).
              detail: `Final: ${nflLatest.final}.`,
            }
          }
          answers={nflWear.answers}
          link={nflLatest ? { href: nflLatest.trackerHref, label: "See the game in the NFL uniform tracker" } : null}
          extraLinks={nflExtraLinks}
          nextOpponent={nflWear.headline ? nextOpp("nfl", nflWear.headline.opponent) : null}
          signup={boxSignup("nfl")}
          record={nflNextRec}
        />
      )}

      {nflTeam && nflWeekStrip && (
        <NflThisWeekStrip data={nflWeekStrip} nickname={nflTeam.nickname} accent={nflTeam.color} />
      )}

      {nbaNext && (
        <TeamWearBox
          accent="#C8102E"
          badge="Official NBA uniform schedule · graded by ColorWay"
          confirmedLabel="Confirmed by the NBA's uniform schedule"
          headline={{
            question: nbaNext.isToday ? `What are the ${nbaNext.team} wearing tonight?` : `What are the ${nbaNext.team} wearing next game?`,
            uniform: nbaFull(nbaNext.jersey),
            swatch: nbaSwatch(nbaNext.jersey),
            confirmed: nbaNext.jersey !== "TBA",
            detail: `${nbaNext.isToday ? "Tonight" : "Next game"} · ${nbaNext.dayLabel} · ${nbaNext.home ? "vs" : "at"} ${nbaNext.opp.name}`,
          }}
          answers={[
            {
              q: `What are the ${nbaNext.opp.name} wearing ${nbaNext.isToday ? "tonight" : "that night"}?`,
              a: `The ${nbaNext.opp.name} are in their ${nbaFull(nbaNext.opp.jersey)}.`,
            },
            ...(nbaNext.grade
              ? [{ q: "How does the matchup look?", a: `We grade the ${nbaNext.team}-${nbaNext.opp.name} jersey matchup a ${nbaNext.grade}.` }]
              : []),
          ]}
          link={{ href: nbaNext.opp.href, label: `See every ${nbaNext.opp.name} jersey this season` }}
          nextOpponent={nextOpp("nba", nbaNext.opp.name)}
          signup={boxSignup("nba")}
          record={nbaNextRec}
        />
      )}

      {winterTeam && winterWeek && (
        <WinterThisWeekStrip data={winterWeek} accent={winterTeam.color} showRecord={winterTeam.league === "nhl"} />
      )}

      {nflWeekSlate && nflWeekSlate.games.length > 0 && (
        <NflWeekBoard slate={nflWeekSlate} answers={nflWeekQa} />
      )}

      {collegeTeam && collegeWear && (
        <TeamWearBox
          accent={leagueColor(post.category)}
          badge="Updated every Saturday"
          headline={collegeWear.headline}
          lastGame={
            collegeWear.last && {
              eyebrow: `Last game · ${collegeWear.last.label} · ${collegeWear.last.matchup}`,
              sentence: `${collegeTeam} wore ${collegeWear.last.uniform}`,
              detail: "Confirmed from the game.",
            }
          }
          answers={collegeWear.answers}
          nextOpponent={collegeWear.headline ? nextOpp("college", collegeWear.headline.opponent, true) : null}
          signup={boxSignup("college")}
        />
      )}

      {/* Team email signup (Jake 11/13). When a this-week box is on the page
          it renders inside it, right under the headline answer (see
          alertSignupInBox); otherwise it sits here under the hero. */}
      {alertSignup && !alertSignupInBox && (
        <div className={ARTICLE_ROW}>
          <div className={ARTICLE_COL}>{alertSignup(false)}</div>
        </div>
      )}

      {jumpItems.length > 0 &&
        (jumpNavIsGames ? (
          <TrackerSearch items={jumpItems} unitLabel="games logged" />
        ) : (
          <TrackerJumpNav items={jumpItems} />
        ))}

      {teamIndex && <TrackerTeamIndex teams={teamIndex} />}

      {/* Daily-updated posts get a signup ABOVE the body as well as below it.
          On a post the length of the MLB tracker the footer form is tens of
          thousands of words past where anyone stops reading, so the page with
          the strongest reason to subscribe was the one never asking. Opt-in via
          `newsletterTop: true` in frontmatter so no other post is affected. */}
      {post.newsletterTop && (
        <div className={`${ARTICLE_ROW} pt-8`}>
          <div className={ARTICLE_COL}>
          <InlineNewsletter
            eyebrow="Updated Every Morning"
            heading="Never check the site to find out."
            body="We log every uniform in every game, every day. Get the day's slate, the standouts, and the misses in one email."
          />
          </div>
        </div>
      )}

      {quickLinkTeams.length > 0 && (
        <div className={`${ARTICLE_ROW} pt-8`}>
          <div className={ARTICLE_COL}>
            <TeamQuickLinks teams={quickLinkTeams} />
          </div>
        </div>
      )}

      {/* Article body + desktop right rail. Below lg the rail is hidden and the
          column is the same 720px it always was; from lg up the grid holds the
          article at up to 720px and a fixed 300px sidebar beside it, and the
          article column shrinks first on narrow desktops so the rail never
          drops under Mediavine's 300px minimum. */}
      <div className="mx-auto max-w-[1120px] px-5 lg:grid lg:grid-cols-[minmax(0,720px)_300px] lg:justify-center lg:gap-10 lg:items-start">
      <main className="min-w-0 max-w-[720px] mx-auto lg:mx-0 py-12">
        {slug === "lakers-jersey-tracker-2025-26" ? (
          <LakersArticle />
        ) : (
          <>
            {uniformLog && <UniformLogBox data={uniformLog} />}
            {hasAffiliateLinks && (
              <p className="mt-0 mb-6 text-[12.5px] text-gray-medium">{AFFILIATE_DISCLOSURE}</p>
            )}
            <article
              className="prose prose-lg max-w-none text-foreground leading-relaxed"
              dangerouslySetInnerHTML={{ __html: articleTop }}
            />
            {winterTeam && (
              <section id="calendar" className="mt-10 mb-10 scroll-mt-28">
                <h2 className="text-[26px] font-extrabold text-blue-dark mb-1">
                  {winterTeam.name} 2026-27 Uniform Calendar
                </h2>
                <p className="text-[14px] text-gray-medium mb-6">
                  Every game, month by month, with the {winterTeam.league === "nba" ? "jersey" : "sweater"} for each date.
                </p>
                <WinterCalendarGrid entry={winterTeam} league={winterTeam.league} />
              </section>
            )}
            {signupMoved && !teamAlerts && teamSignup}
            {articleAfterGrid && (
              <article
                className="prose prose-continued prose-lg max-w-none text-foreground leading-relaxed"
                dangerouslySetInnerHTML={{ __html: articleAfterGrid }}
              />
            )}
            {bodyRest && (
              <article
                className="prose prose-lg max-w-none text-foreground leading-relaxed"
                dangerouslySetInnerHTML={{ __html: bodyRest }}
              />
            )}
            {/* After the article text (Jake 12/2): adds nothing above any in-content ad. */}
            {recordCard && (
              <div className="mt-10">
                <UniformRecordCard data={recordCard} />
              </div>
            )}
            <TwitterEmbed />
            <InstagramEmbed />
            {/* Fan vote placeholders (lib/votes/polls.ts); only posts that have them load it. */}
            {[articleTop, articleAfterGrid, bodyRest].some((h) => h?.includes("data-cw-vote")) && <BracketVote />}
            {[articleTop, articleAfterGrid, bodyRest].some((h) => h?.includes("data-cw-poll")) && <FavoriteVote />}
          </>
        )}

        {teamAlerts}
        <TeamMoreBlock data={teamMore} />
        <ExplainedRail posts={explainedRail} />
        {isExplained(post) && <AskColorWayCta className="my-8" />}

        {/* Byline card — a named human behind every grade */}
        <AuthorBio author={author} />

        <FollowCard />

        <PreferredSourceCard />

        {/* Inline newsletter signup */}
        {!signupMoved && !teamAlerts && (teamSignup || <InlineNewsletter />)}

        {/* Related stories */}
        <RelatedStories posts={relatedPosts} />

        {/* Bottom divider and back link */}
        <div className="border-t border-border mt-12 pt-8 flex items-center justify-between">
          <Link prefetch={false}
            href="/stories"
            className="text-sm text-gray-medium hover:text-orange transition-colors font-medium"
          >
            &larr; All Stories
          </Link>
          <span className="text-xs text-gray-light uppercase tracking-wider">ColorWay Sports</span>
        </div>
      </main>
      <div className="hidden lg:block py-12">
        <StorySidebar posts={relatedPosts} />
      </div>
      </div>

      {upNextPost && (
        <UpNext
          slug={upNextPost.slug}
          title={upNextPost.title}
          category={upNextPost.category}
          gradient={upNextPost.gradient}
          coverImage={upNextPost.coverImage}
          coverImagePosition={upNextPost.coverImagePosition}
          accent={leagueColor(upNextPost.category)}
        />
      )}

      <Footer />
    </>
  );
}

// 2026 World Cup match numbers → knockout round names (104-match format:
// 72 group games, then Round of 32 through the Final).
function wc2026Round(num: number): string {
  if (num <= 72) return "Group Stage";
  if (num <= 88) return "Round of 32";
  if (num <= 96) return "Round of 16";
  if (num <= 100) return "Quarterfinals";
  if (num <= 102) return "Semifinals";
  if (num === 103) return "Third Place";
  return "Final";
}

function LakersArticle() {
  const imgStyle = "rounded-lg mx-auto my-4 max-w-[25%] h-auto block shadow-md";
  return (
    <article className="prose prose-lg max-w-none text-foreground leading-relaxed">
      {/* Jake 11/4: this 2025-26 recap was outranking the 2026-27 schedule for "what are the Lakers wearing tonight". */}
      <div className="not-prose mb-6 rounded-xl px-[18px] py-[14px] text-[16px] leading-snug" style={{ background: "#552583", color: "#fff" }}>
        <strong>Looking for tonight&rsquo;s Lakers jersey?</strong> This page is the 2025-26 season recap. Every 2026-27 game and jersey is in the{" "}
        <Link prefetch={false} href="/stories/lakers-uniform-schedule-2026-27" className="font-extrabold" style={{ color: "#FDB927" }}>Lakers 2026-27 uniform schedule</Link>.
      </div>
      <p>We've been tracking every Lakers uniform this season in a spreadsheet. Game by game, home and away, which jersey they wore and what day it was. 82 games in, the data tells the story we already knew from watching: gold is no longer the default at home, and it's driving us crazy.</p>

      <div className="flex justify-center gap-4 mt-8 mb-1">
        <img src="/images/posts/lakers-gold.jpg" alt="Lakers Gold Jersey" className="rounded-lg w-[22%] h-auto shadow-md" />
        <img src="/images/posts/lakers-white.jpg" alt="Lakers White Jersey" className="rounded-lg w-[22%] h-auto shadow-md" />
        <img src="/images/posts/lakers-purple.jpg" alt="Lakers Purple Jersey" className="rounded-lg w-[22%] h-auto shadow-md" />
        <img src="/images/posts/lakers-black.jpg" alt="Lakers Black Jersey" className="rounded-lg w-[22%] h-auto shadow-md" />
      </div>
      <p className="text-center text-xs text-gray-400 mb-8" style={{ fontStyle: "normal" }}>Uniform images via NBA.com</p>

      <p>Across 41 home games, the Lakers have worn gold just 13 times. White gets 10. Purple gets 9. And the black City Edition gets 9. That means on any given night at Crypto.com Arena, there's less than a one-in-three chance you're seeing the gold jersey.</p>

      <HomeAwayChart />

      <p>There was a time when you turned on a Lakers home game and you knew what you were getting. Gold. Every single night. The only exception was Sundays, when white jersey Sundays were a real tradition. More recently, Saturdays got the white treatment too. But that was it. Gold and white. Home meant gold.</p>

      <p>Now it's a costume rotation. Tuesday gold, Wednesday purple, Friday black, Sunday white. Four different uniforms cycling through the building with no consistency, no identity, no sense of "this is what the Lakers look like at home." It's the NBA's four-uniform system doing exactly what it was designed to do: sell more jerseys, at the expense of everything that made uniform traditions feel like they meant something.</p>

      <p>So we created what we're calling the Home Ratio. It's simple: how often did the Lakers wear the right jersey at home versus the wrong one? Gold or white on the appropriate day counts as traditional. Purple or black at home counts as non-traditional. The result for the full season? 23 to 18. Only 56.1% of home games in the right jersey.</p>

      <HomeRatioChart />

      <p>That green border means traditional. That red border means they wore something they shouldn't have been wearing at home. Look at how much red is in there. Nearly half the home schedule is purple or black jerseys that belong on the road or don't belong in the rotation at all.</p>

      <p>And here's the other thing that kills us: the purple road jersey is being wasted.</p>

      <p>The Lakers' away look used to be simple and perfect: purple on the road, every game. That was the deal across the entire NBA: home team wears white, away team wears their color. It meant every road game was a sea of purple and gold against whatever the home team was wearing. It looked incredible.</p>

      <p>But the league moved away from the white-at-home standard, which means opposing teams are now wearing their colored jerseys at home whenever they feel like it. So the Lakers have to counter with gold or white on the road to avoid color-on-color matchups. The result? Gold leads the away count with 16 games, nearly half of all road contests. Purple only gets 10 road games. The jersey that was built for the road barely gets to travel anymore.</p>

      <FullSeasonChart />

      <p>There's the full season, game by game. Gold leads the overall count with 29 appearances, white at 22, purple at 19, and black at 12. The home ratio already tells you what you need to know: the Lakers are only wearing the right jersey at home 56.1% of the time. That number should be 100%.</p>

      <TotalAppearancesChart />
    </article>
  );
}
