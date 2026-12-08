import nfl from "@/content/data/quizzes/nfl-logo-quiz-hard.json";
import nfl2 from "@/content/data/quizzes/nfl-logo-quiz-hard-2.json";
import nfl3 from "@/content/data/quizzes/nfl-logo-quiz-hard-3.json";
import nfl4 from "@/content/data/quizzes/nfl-logo-quiz-hard-4.json";
import nba from "@/content/data/quizzes/nba-logo-quiz-hard.json";
import nba2 from "@/content/data/quizzes/nba-logo-quiz-hard-2.json";
import nba3 from "@/content/data/quizzes/nba-logo-quiz-hard-3.json";
import nba4 from "@/content/data/quizzes/nba-logo-quiz-hard-4.json";
// NHL parts 2-4 use only the 24 teams NOT in the hidden part-1 (TikTok) set.
import nhl2 from "@/content/data/quizzes/nhl-logo-quiz-hard-2.json";
import nhl3 from "@/content/data/quizzes/nhl-logo-quiz-hard-3.json";
import nhl4 from "@/content/data/quizzes/nhl-logo-quiz-hard-4.json";
// MLB parts 2-4 use only the 22 teams NOT in the hidden part-1 set.
import mlb2 from "@/content/data/quizzes/mlb-logo-quiz-hard-2.json";
import mlb3 from "@/content/data/quizzes/mlb-logo-quiz-hard-3.json";
import mlb4 from "@/content/data/quizzes/mlb-logo-quiz-hard-4.json";
import sec from "@/content/data/quizzes/sec-logo-quiz-hard.json";
import bigTen from "@/content/data/quizzes/big-ten-logo-quiz-hard.json";
// Jersey quizzes (11/16): pieces cut from the tracker jersey images in public/.
import nflJersey from "@/content/data/quizzes/nfl-jersey-quiz-hard.json";
import nflJersey2 from "@/content/data/quizzes/nfl-jersey-quiz-hard-2.json";
import nflJersey3 from "@/content/data/quizzes/nfl-jersey-quiz-hard-3.json";
import nbaJersey from "@/content/data/quizzes/nba-jersey-quiz-hard.json";
import nbaJersey2 from "@/content/data/quizzes/nba-jersey-quiz-hard-2.json";
// NHL jersey quizzes leave out the hidden NHL TikTok quiz teams
// (TOR, DET, PIT, CHI, VAN, SEA, WPG, MIN).
import nhlJersey from "@/content/data/quizzes/nhl-jersey-quiz-hard.json";
import nhlJersey2 from "@/content/data/quizzes/nhl-jersey-quiz-hard-2.json";
// NHL and MLB quizzes are hidden for now: re-enable after TikTok posts.
// Their JSON and images stay in the repo; uncomment these two imports and add
// nhl, mlb back to RAW below to publish them (pages, hub cards, next-quiz
// chain and sitemap all follow RAW).
import nhl from "@/content/data/quizzes/nhl-logo-quiz-hard.json"; // re-enabled 11/17 after the TikTok post
// TikTok landing (12/5): the 11/15 NFL old-logo TikTok and the 11/21 college
// football hard TikTok as site quizzes (pieces cut from those social folders).
import nflOld from "@/content/data/quizzes/nfl-old-logo-quiz.json";
import cfb from "@/content/data/quizzes/college-football-logo-quiz-hard.json";
// import mlb from "@/content/data/quizzes/mlb-logo-quiz-hard.json";
import { teamSlug, LEAGUE_LOGOS, TEAM_LOGOS } from "@/lib/teamLogos";
import { buildTeamQuickLinks } from "@/lib/teamQuickLinks";

// Logo quizzes (site plan 11/16, item #3): the TikTok logo-piece quizzes as
// real, server-rendered pages. Each quiz is a JSON file in content/data/quizzes/;
// its images are cut by scripts/build-quiz-assets.mjs into public/quiz/<slug>/
// (q<n>.webp = the piece, a<n>.webp = the full logo). To add a quiz: write the
// JSON, import it below, run the script, commit the images.

export interface QuizItemData {
  /** Short code of the logo file in the social source folder, e.g. "atl". */
  abbr: string;
  /** Source image file name, for quizzes whose source is a folder in public/
   *  (jersey quizzes): the piece is cut from <source>/<file>. */
  file?: string;
  /** Full club name, exactly as on the site (lib/teamLogos), e.g. "Atlanta Falcons". */
  team: string;
  /** Crop box as fractions of the source logo: [x0, y0, x1, y1]. */
  box: number[];
  /** Optional nudge shown under the piece. */
  hint?: string;
  /** What the piece actually shows, said after the reveal. */
  piece: string;
  /** One-line fact about the logo, shown with the answer. */
  fact: string;
  /** Optional team story to send the reader to (logo or uniform history). */
  story?: string;
}

/** What a quiz is made of. Old JSON files have no type: they are logo quizzes. */
export type QuizType = "logo" | "jersey" | "oldlogo";

export interface QuizData {
  slug: string;
  type?: QuizType;
  league: string;
  leagueName: string;
  title: string;
  headline: string;
  description: string;
  intro: string[];
  /** Folder under ~/Desktop/ColorWay Sports/social the pieces were cut from,
   *  or a repo folder starting with "public/" (jersey quizzes). */
  source: string;
  published: string;
  readMore: { label: string; href: string }[];
  items: QuizItemData[];
}

export interface QuizLink {
  label: string;
  href: string;
}

export interface QuizItem extends QuizItemData {
  n: number;
  pieceSrc: string;
  logoSrc: string;
  /** Uniform schedule post, all team stories, plus the item's own story if set. */
  links: QuizLink[];
  /** Four team names to tap, the right one among them (fixed per question, so
   *  the server and client markup always match). */
  choices: string[];
}

export interface Quiz extends Omit<QuizData, "items" | "type"> {
  type: QuizType;
  items: QuizItem[];
  leagueLogo?: string;
}

/** Wording that changes with the quiz type (page titles, question, score line). */
export const QUIZ_TYPE_COPY: Record<QuizType, { noun: string; question: string; hubTitle: string; titleTail: string }> = {
  logo: {
    noun: "Logo",
    question: "Whose Logo Is This?",
    hubTitle: "Logo Quizzes",
    titleTail: "Name The Team From A Tiny Piece Of Its Logo",
  },
  jersey: {
    noun: "Jersey",
    question: "Whose Jersey Is This?",
    hubTitle: "Jersey Quizzes",
    titleTail: "Name The Team From A Tiny Piece Of Its Jersey",
  },
  oldlogo: {
    noun: "Old Logo",
    question: "Whose Old Logo Is This?",
    hubTitle: "Old Logo Quizzes",
    titleTail: "Name The Team From A Tiny Piece Of Its Old Logo",
  },
};

// Order here is the order inside each league group on the /quiz hub and the
// "next quiz" chain (it runs league by league, then wraps).
// MLB part 1 hidden: re-enable after its TikTok post by putting mlb before mlb2.
// (NHL part 1 re-enabled 11/17.)
const RAW: QuizData[] = [
  nfl, nfl2, nfl3, nfl4,
  nba, nba2, nba3, nba4,
  nhl, nhl2, nhl3, nhl4,
  mlb2, mlb3, mlb4,
  cfb, sec, bigTen,
  nflJersey, nflJersey2, nflJersey3,
  nbaJersey, nbaJersey2,
  nhlJersey, nhlJersey2,
  nflOld,
] as QuizData[];

/** Hub sections by type, in order. Inside "logo", quizzes are grouped by league (QUIZ_GROUPS). */
export const QUIZ_TYPE_ORDER: QuizType[] = ["logo", "jersey", "oldlogo"];

/** Hub sections, in order. A quiz goes in the group whose leagueName matches. */
export const QUIZ_GROUPS: { title: string; leagueNames: string[] }[] = [
  { title: "NFL", leagueNames: ["NFL"] },
  { title: "NBA", leagueNames: ["NBA"] },
  { title: "NHL", leagueNames: ["NHL"] },
  { title: "MLB", leagueNames: ["MLB"] },
  { title: "College Football", leagueNames: ["College Football", "SEC", "Big Ten", "ACC", "Big 12"] },
];

export const QUIZ_SIZE = 8;

// Built once per process: it walks every post to find the schedule posts.
let quickLinks: ReturnType<typeof buildTeamQuickLinks> | undefined;

function teamLinks(item: QuizItemData): QuizLink[] {
  const slug = teamSlug(item.team);
  quickLinks ??= buildTeamQuickLinks();
  const quick = quickLinks[slug];
  const links: QuizLink[] = [];
  if (item.story) links.push({ label: `${item.team} Logo And Jersey History`, href: item.story });
  const schedule = quick?.links.find((l) => l.kind === "schedule");
  if (schedule) links.push({ label: schedule.label, href: schedule.href });
  links.push({ label: `All ${item.team} Stories`, href: `/stories?team=${slug}` });
  return links;
}

// Small seeded shuffle: the wrong answers are random-looking but fixed for each
// question, so every render (server, client, rebuild) shows the same four.
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Wrong-answer pool: every club in the league (pro leagues), or every school
 *  in any college quiz (well-known names, so the choices stay fair). */
function choicePool(q: QuizData): string[] {
  if (["nfl", "nba", "nhl", "mlb"].includes(q.league)) {
    return Object.entries(TEAM_LOGOS)
      .filter(([, src]) => src.startsWith(`/logos/teams/${q.league}-`))
      .map(([name]) => name);
  }
  return [...new Set(RAW.filter((r) => r.league === q.league).flatMap((r) => r.items.map((i) => i.team)))];
}

function choicesFor(q: QuizData, item: QuizItemData, n: number, pool: string[]): string[] {
  const rand = seeded(`${q.slug}:${n}`);
  const wrong = shuffle(pool.filter((t) => t !== item.team), rand).slice(0, 3);
  return shuffle([item.team, ...wrong], rand);
}

function hydrate(q: QuizData): Quiz {
  const pool = choicePool(q);
  return {
    ...q,
    type: q.type ?? "logo",
    leagueLogo: LEAGUE_LOGOS[q.league],
    items: q.items.map((item, i) => ({
      ...item,
      n: i + 1,
      pieceSrc: `/quiz/${q.slug}/q${i + 1}.webp`,
      logoSrc: `/quiz/${q.slug}/a${i + 1}.webp`,
      links: teamLinks(item),
      choices: choicesFor(q, item, i + 1, pool),
    })),
  };
}

export function getAllQuizzes(): Quiz[] {
  return RAW.map(hydrate);
}

/** The published quizzes without links (no post walk): cheap enough for ISR renders. */
export function getQuizData(slug: string): QuizData | undefined {
  return RAW.find((q) => q.slug === slug);
}

export function getQuiz(slug: string): Quiz | undefined {
  const raw = RAW.find((q) => q.slug === slug);
  return raw ? hydrate(raw) : undefined;
}

// TikTok landing (12/5). Captions send people to /quiz, so the page opens on
// a playable quiz that matches what they just watched. Change LANDING_QUIZ to
// the slug of the latest TikTok quiz that is also live on the site.
export const LANDING_QUIZ = "nfl-logo-quiz-hard";

/** The quizzes that match our best TikToks, played in this order ("Play the
 *  next one" runs through them first, then on through the rest of RAW). */
export const FEATURED_QUIZZES = [
  { slug: "nfl-logo-quiz-hard", short: "NFL Hard" },
  { slug: "nfl-old-logo-quiz", short: "NFL Old Logos" },
  { slug: "nhl-logo-quiz-hard", short: "NHL Hard" },
  { slug: "college-football-logo-quiz-hard", short: "College Football" },
];

/** The quiz after this one, wrapping around, so every page ends on another quiz. */
export function nextQuiz(slug: string): Quiz {
  const f = FEATURED_QUIZZES.findIndex((x) => x.slug === slug);
  if (f >= 0 && f < FEATURED_QUIZZES.length - 1) return getQuiz(FEATURED_QUIZZES[f + 1].slug)!;
  // After the last featured quiz, pick up the regular chain where it left off.
  const i = RAW.findIndex((q) => q.slug === slug);
  let next = RAW[(i + 1) % RAW.length];
  if (f >= 0 || FEATURED_QUIZZES.some((x) => x.slug === next.slug)) {
    // Skip featured quizzes in the regular chain so a reader never loops
    // straight back into one they just played.
    for (let k = 1; k <= RAW.length; k++) {
      const cand = RAW[(i + k) % RAW.length];
      if (!FEATURED_QUIZZES.some((x) => x.slug === cand.slug)) {
        next = cand;
        break;
      }
    }
  }
  return hydrate(next);
}

/** The best "keep reading" hub for each league, for the end-of-quiz screen.
 *  Dated on purpose: update the NFL line each week with the new week guide. */
const LEAGUE_HUB: Record<string, QuizLink> = {
  nfl: { label: "NFL Week 14 Uniforms: What Every Team Is Wearing", href: "/stories/nfl-week-14-uniforms-2026" },
  nhl: { label: "NHL Hometown Remix Jerseys: All 32, With Debut Dates", href: "/stories/nhl-hometown-remix-2026-27" },
  nba: { label: "NBA Uniform Tracker: What Every Team Wore", href: "/nba-tracker" },
  mlb: { label: "MLB Uniform Tracker: What Every Team Wore", href: "/mlb-tracker" },
  college: { label: "College Football Playoff Uniforms 2026-27", href: "/stories/college-football-playoff-uniforms-2026-27" },
};

export interface QuizEndLinks {
  story: QuizLink;
  hub: QuizLink;
}

/** The two site links on the end screen (the third is the next quiz): a team
 *  story from the quiz (its own "why" story, else a uniform schedule page),
 *  and the league hub. */
export function endLinks(quiz: Quiz): QuizEndLinks {
  const withStory = quiz.items.find((i) => i.story);
  let story: QuizLink | undefined = withStory ? { label: withStory.links[0].label, href: withStory.story! } : undefined;
  if (!story) {
    for (const item of quiz.items) {
      const s = item.links.find((l) => l.href.startsWith("/stories/") && /schedule/i.test(l.label));
      if (s) {
        story = s;
        break;
      }
    }
  }
  story ??= quiz.readMore[0];
  const hub = LEAGUE_HUB[quiz.league] ?? quiz.readMore[1] ?? quiz.readMore[0];
  return { story, hub };
}

/** The site stories behind our most-watched "why" TikToks (12/5). */
export const TIKTOK_STORY_SLUGS = [
  "eagles-kelly-green-games-2026",
  "why-do-the-lions-wear-1934-throwbacks-on-thanksgiving",
  "what-is-the-nfl-rivalries-uniform-program",
  "why-notre-dame-helmets-are-real-gold",
  "why-bears-wear-gsh-on-sleeves",
  "why-yankees-have-no-names-on-jerseys",
];
