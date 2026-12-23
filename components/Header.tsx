"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { leagueColor } from "@/lib/leagueColors";
import { HolidayBand } from "@/components/Holiday";
import { TEAM_LOGOS, COMPETITION_LOGOS, teamSlug } from "@/lib/teamLogos";
import teamPageIds from "@/content/data/team-page-ids.json";
import { CFB_CONFERENCE_SCHOOLS, TEAM_GROUPS, groupPath, groupsOf, hubByNavLabel } from "@/lib/teamGroups";

// A club in the league menus opens its team page (Jake 11/4) when it has one;
// everything else (soccer clubs, conferences) keeps its /stories?team= list.
const TEAM_PAGES = new Set(teamPageIds as string[]);
const LEAGUE_CODE: Record<string, string> = { NFL: "nfl", NBA: "nba", NHL: "nhl", MLB: "mlb", CFB: "cfb" };
// Card ids built from logo files differ from the name slug in one case.
const NAME_ID_ALIAS: Record<string, string> = { "mlb:athletics": "mlb:oakland-athletics" };
function teamHref(leagueLabel: string, name: string): string {
  // A college conference row opens its conference page (11/19).
  const conf = leagueLabel === "CFB" ? TEAM_GROUPS.find((g) => g.league === "cfb" && g.name === name) : undefined;
  if (conf) return groupPath(conf);
  const raw = `${LEAGUE_CODE[leagueLabel]}:${teamSlug(name)}`;
  const id = NAME_ID_ALIAS[raw] ?? raw;
  return TEAM_PAGES.has(id) ? `/teams/${id.replace(":", "/")}` : `/stories?team=${encodeURIComponent(teamSlug(name))}`;
}

// Nav rows look up team logos first, then soccer competitions / racing series.
const teamLogos: Record<string, string> = {
  ...TEAM_LOGOS,
  ...COMPETITION_LOGOS,
  // Schools added to the conference lists 11/19 (logos keyed by slug only in lib/teamLogos).
  "Louisiana Ragin' Cajuns": "/logos/teams/ncaa-louisiana-ragin-cajuns.png",
  "Southern Miss Golden Eagles": "/logos/teams/ncaa-southern-miss-golden-eagles.png",
  "Troy Trojans": "/logos/teams/ncaa-troy-trojans.png",
  "UAB Blazers": "/logos/teams/ncaa-uab-blazers.png",
  "Western Kentucky Hilltoppers": "/logos/teams/ncaa-western-kentucky-hilltoppers.png",
  "Wyoming Cowboys": "/logos/teams/ncaa-wyoming-cowboys.png",
};

// Team logos come from the shared lib/teamLogos map (single source of truth).

type NavLeague = {
  label: string;
  storiesLink: { label: string; href: string };
  teams: string[];
  leagueLogo?: string;
  extraLinks?: { label: string; href: string }[];
  /** Competition -> its clubs, shown behind a caret inside the dropdown. */
  subTeams?: Record<string, string[]>;
};

const leagues: NavLeague[] = [
  {
    label: "NFL",
    storiesLink: { label: "NFL Stories", href: "/stories?league=nfl" },
    leagueLogo: "/logos/leagues/nfl.png",
    teams: [
      "Arizona Cardinals", "Atlanta Falcons", "Baltimore Ravens", "Buffalo Bills",
      "Carolina Panthers", "Chicago Bears", "Cincinnati Bengals", "Cleveland Browns",
      "Dallas Cowboys", "Denver Broncos", "Detroit Lions", "Green Bay Packers",
      "Houston Texans", "Indianapolis Colts", "Jacksonville Jaguars", "Kansas City Chiefs",
      "Las Vegas Raiders", "Los Angeles Chargers", "Los Angeles Rams", "Miami Dolphins",
      "Minnesota Vikings", "New England Patriots", "New Orleans Saints", "New York Giants",
      "New York Jets", "Philadelphia Eagles", "Pittsburgh Steelers", "San Francisco 49ers",
      "Seattle Seahawks", "Tampa Bay Buccaneers", "Tennessee Titans", "Washington Commanders",
    ],
    // The current week's guide (was the Thanksgiving hub through Week 12).
    extraLinks: [
      { label: "NFL Week 16 Uniforms", href: "/stories/nfl-week-16-uniforms-2026" },
      // 12/3: every NFL, college, NBA and NHL game Friday to Monday (moves on its own each Tuesday).
      { label: "This Weekend's Uniforms", href: "/weekend" },
      // Site plan 11/16 item 6: win-loss in every uniform, from our own game logs.
      { label: "Uniform Records", href: "/uniform-records" },
    ],
  },
  {
    label: "CFB",
    storiesLink: { label: "College Football Stories", href: "/stories?league=college" },
    leagueLogo: "/logos/leagues/college-football.svg",
    // Conferences, each behind a caret with its schools, the same pattern as
    // Premier League under Soccer. Only schools with a uniform schedule post are
    // listed; a school opens its team page and a conference row its conference
    // page (/college-football/<conf>, 11/19).
    // Conference membership checked against ESPN for the 2026 season.
    teams: [
      "SEC", "Big Ten", "ACC", "Big 12", "Pac-12", "American Conference",
      "Mountain West", "Sun Belt", "MAC", "Conference USA", "FBS Independents",
    ],
    // Schools per conference live in lib/teamGroups.ts (11/19), shared with
    // the conference pages so the two lists can never drift apart.
    subTeams: CFB_CONFERENCE_SCHOOLS,
    extraLinks: [
      { label: "Conference Championship Uniforms 2026", href: "/stories/college-football-conference-championship-uniforms-2026" },
      { label: "Army-Navy Uniforms 2026", href: "/stories/army-navy-2026-uniform-ivy-soldier-4th-infantry-division-graded" },
    ],
  },
  {
    label: "NBA",
    storiesLink: { label: "NBA Stories", href: "/stories?league=nba" },
    leagueLogo: "/logos/leagues/nba.png",
    teams: [
      "Atlanta Hawks", "Boston Celtics", "Brooklyn Nets", "Charlotte Hornets",
      "Chicago Bulls", "Cleveland Cavaliers", "Dallas Mavericks", "Denver Nuggets",
      "Detroit Pistons", "Golden State Warriors", "Houston Rockets", "Indiana Pacers",
      "LA Clippers", "Los Angeles Lakers", "Memphis Grizzlies", "Miami Heat",
      "Milwaukee Bucks", "Minnesota Timberwolves", "New Orleans Pelicans", "New York Knicks",
      "Oklahoma City Thunder", "Orlando Magic", "Philadelphia 76ers", "Phoenix Suns",
      "Portland Trail Blazers", "Sacramento Kings", "San Antonio Spurs", "Toronto Raptors",
      "Utah Jazz", "Washington Wizards",
    ],
  },
  {
    label: "MLB",
    storiesLink: { label: "MLB Stories", href: "/stories?league=mlb" },
    leagueLogo: "/logos/leagues/mlb.png",
    teams: [
      "Arizona Diamondbacks", "Athletics", "Atlanta Braves", "Baltimore Orioles", "Boston Red Sox",
      "Chicago Cubs", "Chicago White Sox", "Cincinnati Reds", "Cleveland Guardians",
      "Colorado Rockies", "Detroit Tigers", "Houston Astros", "Kansas City Royals",
      "Los Angeles Angels", "Los Angeles Dodgers", "Miami Marlins", "Milwaukee Brewers",
      "Minnesota Twins", "New York Mets", "New York Yankees",
      "Philadelphia Phillies", "Pittsburgh Pirates", "San Diego Padres", "San Francisco Giants",
      "Seattle Mariners", "St. Louis Cardinals", "Tampa Bay Rays", "Texas Rangers",
      "Toronto Blue Jays", "Washington Nationals",
    ],
  },
  {
    label: "NHL",
    storiesLink: { label: "NHL Stories", href: "/stories?league=nhl" },
    leagueLogo: "/logos/leagues/nhl.png",
    teams: [
      "Anaheim Ducks", "Boston Bruins", "Buffalo Sabres", "Calgary Flames",
      "Carolina Hurricanes", "Chicago Blackhawks", "Colorado Avalanche", "Columbus Blue Jackets",
      "Dallas Stars", "Detroit Red Wings", "Edmonton Oilers", "Florida Panthers",
      "Los Angeles Kings", "Minnesota Wild", "Montreal Canadiens", "Nashville Predators",
      "New Jersey Devils", "New York Islanders", "New York Rangers", "Ottawa Senators",
      "Philadelphia Flyers", "Pittsburgh Penguins", "San Jose Sharks", "Seattle Kraken",
      "St. Louis Blues", "Tampa Bay Lightning", "Toronto Maple Leafs", "Utah Mammoth",
      "Vancouver Canucks", "Vegas Golden Knights", "Washington Capitals", "Winnipeg Jets",
    ],
  },
  {
    label: "Soccer",
    storiesLink: { label: "All Soccer Stories", href: "/stories?league=soccer" },
    leagueLogo: "/logos/leagues/soccer-ball.svg",
    // Competitions, each with its own mark, the way this menu has always read.
    // The Premier League row carries a caret because it is the one competition
    // whose clubs all have pages; see subTeams below.
    teams: [
      "International Competitions",
      "UEFA Champions League",
      "Premier League",
      "La Liga",
      "Serie A",
      "Bundesliga",
      "Ligue 1",
      "MLS",
    ],
    subTeams: {
      "Premier League": [
        "Arsenal", "Aston Villa", "Bournemouth", "Brentford", "Brighton",
        "Chelsea", "Coventry City", "Crystal Palace", "Everton", "Fulham",
        "Hull City", "Ipswich Town", "Leeds United", "Liverpool", "Manchester City",
        "Manchester United", "Newcastle", "Nottingham Forest", "Sunderland", "Tottenham",
      ],
    },
  },
  {
    // College basketball, promoted out of More 9/30. Sits after
    // Soccer (F1 and NASCAR moved under More 11/2). No school pages
    // yet, so the dropdown is the league stories page plus its posts; schools
    // join as conferences-with-carets, like CFB, once they have schedule posts.
    label: "CBB",
    storiesLink: { label: "College Basketball Stories", href: "/stories?league=cbb" },
    leagueLogo: "/logos/leagues/college-basketball.svg",
    teams: [],
    extraLinks: [
      { label: "2026 Final Four Court Design", href: "/stories/ncaa-final-four-court-design-2026" },
      { label: "Final Four Court and Broadcast Review", href: "/stories/final-four-court-broadcast-review-2026" },
      { label: "ESPN College Basketball New Logo", href: "/stories/espn-college-basketball-new-logo-2026" },
      { label: "March Madness Expansion to 76 Teams", href: "/stories/march-madness-76-team-expansion-2026" },
    ],
  },
  {
    // The long tail. Each of these graduates to its own rail item once it has
    // enough stories to be worth a permanent slot.
    label: "More",
    storiesLink: { label: "All Stories", href: "/stories" },
    teams: [],
    extraLinks: [
      // Jake 11/2: F1 and NASCAR moved here from the main bar; we rarely post
      // new racing stories and neither earns.
      // Jake 11/13: every court, end zone, field and stadium story in one place.
      { label: "Courts & Fields", href: "/courts-and-fields" },
      // 11/19: minor league baseball, G League, PWHL, lacrosse, junior hockey.
      { label: "More Sports", href: "/more-sports" },
      // Site plan 11/16: every "why" and origin story in one place.
      { label: "Explained", href: "/explained" },
      { label: "Ask ColorWay", href: "/ask" },
      { label: "Logo Quizzes", href: "/quiz" },
      { label: "F1", href: "/stories?league=f1" },
      { label: "NASCAR", href: "/stories?league=nascar" },
      // Jake 10/30: WNBA posts were filed under NBA (Comets logo); own league now.
      { label: "WNBA", href: "/stories?league=wnba" },
      { label: "Rugby", href: "/stories?league=rugby" },
      { label: "Cricket", href: "/stories?league=cricket" },
      { label: "Tennis", href: "/stories?league=tennis" },
      { label: "Golf", href: "/stories?league=golf" },
      { label: "UFL", href: "/stories?league=ufl" },
      // SUGGESTION (Jersey of the Day mock, not live): once Jake approves the
      // page, add it here, or as a top-level navLinks item next to News.
      // { label: "Jersey of the Day", href: "/jersey-of-the-day" },
    ],
  },
];

// "Home" is deliberately absent: the ColorWay Sports wordmark is the home link.
const navLinks = [
  // Same order as the homepage (Jake 11/4): your teams, what's new, tonight.
  // Each club's page is in the league menus. Stories left the top nav 9/30
  // (sportslogos.net model); "Latest" (/news) now holds the newest stories
  // and The Wire, and /stories is still reached from there and the footer.
  { label: "My Teams", href: "/my-teams" },
  { label: "Today's Uniforms", href: "/tonight" },
  // Weekend hub (Jake approved 12/3): Friday to Monday across the four leagues.
  { label: "This Weekend", href: "/weekend" },
  { label: "Stories", href: "/news" },
  { label: "Contact", href: "/contact" },
];

// The live daily trackers, pinned to the top of the phone menu: on a game night
// these are what most phone readers are looking for. `calendar` is each league's
// per-team calendar hub (/nfl-tracker, /mlb-tracker, /nhl-tracker, /nba-tracker); the NFL hub
// links on to the uniform schedule post.
const trackerLinks = [
  { league: "NFL", logo: "/logos/leagues/nfl.png", href: "/stories/nfl-uniform-tracker-2026", calendar: { label: "Calendars", href: "/nfl-tracker" }, schedule: "/stories/nfl-uniform-schedule-2026" },
  { league: "MLB", logo: "/logos/leagues/mlb.png", href: "/stories/mlb-uniform-tracker-2026", calendar: { label: "Calendars", href: "/mlb-tracker" }, schedule: "/stories/mlb-uniform-schedule-2026" },
  { league: "NHL", logo: "/logos/leagues/nhl.png", href: "/stories/nhl-uniform-tracker-2026-27", calendar: { label: "Calendars", href: "/nhl-tracker" }, schedule: "/stories/nhl-uniform-schedule-2026-27" },
  { league: "NBA", logo: "/logos/leagues/nba.png", href: "/stories/nba-uniform-tracker-2026-27", calendar: { label: "Calendars", href: "/nba-tracker" }, schedule: "/stories/nba-uniform-schedule-2026-27" },
];

type SearchIndex = {
  posts: { t: string; s: string; l: string; e?: string }[];
  teams: { n: string; s: string; g?: string }[];
};

// Rank matches so a typed "lakers" surfaces the Los Angeles Lakers team page
// above any story that merely mentions them: word-start beats mid-word, and
// teams outrank stories at equal quality.
//
// Multi-word queries match on EVERY term rather than the exact phrase, because
// nobody types a headline verbatim — "roof status" has to find "Is the Globe
// Life Field Roof Open Today? Rangers 2026 Roof Schedule".
function scoreMatch(haystack: string, query: string) {
  const h = haystack.toLowerCase();
  const terms = query.split(/\s+/).filter(Boolean);
  if (!terms.length) return -1;
  let worst = 0;
  for (const t of terms) {
    const i = h.indexOf(t);
    if (i < 0) return -1;
    const rank = i === 0 ? 0 : /\s|-|\(/.test(h[i - 1]) ? 1 : 2;
    if (rank > worst) worst = rank;
  }
  return worst;
}

const hasDropdown = (l: NavLeague) => l.teams.length > 0 || (l.extraLinks?.length ?? 0) > 0;

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState<string | null>(null);
  const [mobileLeague, setMobileLeague] = useState<string | null>(null);
  const [mobileSub, setMobileSub] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [sugOpen, setSugOpen] = useState(false);
  const [activeSug, setActiveSug] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const dropdownTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Logo <img> tags inside a menu render only once that menu has been opened.
  // The links themselves are always in the server HTML (internal-link SEO),
  // but ~350 hidden logo images on every page drove most of the 2026-10
  // Vercel edge-request and transfer overage. Once a menu has opened, its
  // logos stay mounted so reopening never flickers.
  // Keys: desktop dropdowns = league label, mobile accordions = "m:" + label,
  // the mobile drawer itself = "m:drawer".
  const [openedMenus, setOpenedMenus] = useState<Set<string>>(() => new Set());
  const markOpened = (key: string) =>
    setOpenedMenus((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/stories?q=${encodeURIComponent(searchQuery.trim())}`;
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  // Pull the index on first focus only — no cost for readers who never search.
  const loadIndex = () => {
    if (index) return;
    fetch("/search-index.json")
      .then((r) => r.json())
      .then(setIndex)
      .catch(() => {});
  };

  // Dismiss suggestions on an outside click.
  useEffect(() => {
    if (!sugOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!searchBoxRef.current?.contains(e.target as Node)) setSugOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [sugOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!openDropdown) return;
    const handler = () => setOpenDropdown(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [openDropdown]);

  // Solid navy at the top, frosted liquid glass once you scroll
  useEffect(() => {
    // Hysteresis (Jake 11/13: "make sure it doesn't look glitchy"): turns to glass
    // past 24px and back to blue under 8px, so a page resting near the top never
    // flickers between the two. rAF keeps it to one update per frame.
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        setScrolled((was) => (was ? y > 8 : y > 24));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Teams first, then stories. Both capped so the panel never runs off-screen.
  const q = searchQuery.trim().toLowerCase();
  const suggestions = (() => {
    if (!index || q.length < 2) return { teams: [], posts: [] };
    const teams = index.teams
      .map((t) => ({ t, r: scoreMatch(t.n, q) }))
      .filter((x) => x.r >= 0)
      .sort((a, b) => a.r - b.r || a.t.n.length - b.t.n.length)
      .slice(0, 4)
      .map((x) => x.t);
    const posts = index.posts
      .map((p) => {
        const inTitle = scoreMatch(p.t, q);
        if (inTitle >= 0) return { p, r: inTitle };
        // Excerpt hits still surface, just below everything matched by title.
        const inBody = scoreMatch(`${p.t} ${p.e ?? ""}`, q);
        return { p, r: inBody < 0 ? -1 : inBody + 10 };
      })
      .filter((x) => x.r >= 0)
      .sort((a, b) => a.r - b.r)
      .slice(0, 6)
      .map((x) => x.p);
    return { teams, posts };
  })();
  const flatSuggestions = [
    ...suggestions.teams.map((t) => `/stories?team=${encodeURIComponent(t.s)}`),
    ...suggestions.posts.map((p) => `/stories/${p.s}`),
  ];
  const hasSuggestions = flatSuggestions.length > 0;

  const onSearchKeyDown = (e: React.KeyboardEvent) => {
    if (!sugOpen || !hasSuggestions) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSug((i) => (i + 1) % flatSuggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSug((i) => (i <= 0 ? flatSuggestions.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeSug >= 0) {
      e.preventDefault();
      window.location.href = flatSuggestions[activeSug];
    } else if (e.key === "Escape") {
      setSugOpen(false);
    }
  };

  const handleMouseEnter = (label: string) => {
    if (dropdownTimeout.current) clearTimeout(dropdownTimeout.current);
    markOpened(label);
    setOpenDropdown(label);
  };

  const handleMouseLeave = () => {
    dropdownTimeout.current = setTimeout(() => setOpenDropdown(null), 200);
  };

  return (
    <>
      <header className={`sticky top-0 z-50 border-b border-black/[0.08] transition-[background-color,box-shadow,backdrop-filter] duration-[450ms] ease-[cubic-bezier(0.22,0.8,0.2,1)] ${scrolled ? "bg-transparent backdrop-blur-[24px] backdrop-saturate-[1.6] shadow-[0_4px_20px_rgba(10,23,51,0.10)]" : "bg-white shadow-none"}`}>
        {/* Royal band behind the top row only (Jake 11/13): logo row blue, league row stays white on desktop */}
        <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-[60px] sm:h-[72px] lg:h-[64px] pointer-events-none transition-[background-color,box-shadow] duration-[450ms] ease-[cubic-bezier(0.22,0.8,0.2,1)] ${scrolled ? "bg-white/[0.62] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(0,0,0,0.04)]" : "bg-[#0025CC]"}`} />
        {/* Lower half (league row / phone quick bar): frosted white when scrolled, so the whole header reads as glass */}
        <div aria-hidden="true" className={`absolute inset-x-0 top-[60px] sm:top-[72px] lg:top-[64px] bottom-0 pointer-events-none transition-[background-color,box-shadow] duration-[450ms] ease-[cubic-bezier(0.22,0.8,0.2,1)] ${scrolled ? "bg-white/80" : "bg-white"}`} />
        <HolidayBand />
        <div className="relative w-full max-w-[1140px] mx-auto px-4 sm:px-8 flex items-center justify-between h-[60px] sm:h-[72px] gap-6 lg:h-[64px] lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-x-12 lg:items-center">
          {/* Logo — Outline Stamp + Hanken wordmark */}
          <Link prefetch={false} href="/" aria-label="ColorWay Sports home" className="flex items-center gap-2 sm:gap-2.5 lg:gap-2 min-w-0 flex-shrink-0">
            <svg width="28" height="28" viewBox="92 92 840 840" className="sm:w-[31px] sm:h-[31px] lg:w-[28px] lg:h-[28px]" style={{ minWidth: 28 }} aria-hidden="true">
              {/* B3 badge (Jake 11/12): black outer ring, thick black inner ring, black flag; the centre is see-through so it frosts with the header glass */}
              {/* Royal header (Jake 11/13): B3 badge as on the socials, white disc, black rings and flag */}
              <circle cx="512" cy="512" r="420" fill="#ffffff" />
              <circle cx="512" cy="512" r="406" fill="none" stroke="#0b0b0f" strokeWidth="28" />
              <circle cx="512" cy="512" r="340" fill="none" stroke="#0b0b0f" strokeWidth="15" />
              <g fill="#0b0b0f">
                <circle cx="411" cy="345" r="26" />
                <rect x="398" y="345" width="29" height="373" rx="14" />
                <path d="M412,387 L427,390 L677,440 L567,500 L677,561 L427,588 L412,590 Z" />
              </g>
            </svg>
            <div className="flex flex-col min-w-0">
              {/* Wordmark only: Jake 11/12 dropped the "Every Jersey. Every Logo. Every Detail." tagline from the header */}
              <span className="text-[24px] sm:text-[29px] lg:text-[27px] max-[359px]:text-[20px] tracking-[-0.02em] leading-none" style={{ fontFamily: "var(--font-display)", fontWeight: 800, color: scrolled ? "#0b0b0f" : "#ffffff", whiteSpace: "nowrap", transition: "color 450ms cubic-bezier(0.22,0.8,0.2,1)" }}>
                ColorWay Sports
              </span>
            </div>
          </Link>

          {/* Row 1 centre — persistent search. Sits between the wordmark and the
              utility links so the masthead reads brand / find / about, and the
              league rail below carries all the section navigation. */}
          <div ref={searchBoxRef} className="hidden lg:block flex-1 min-w-0 relative">
            <form onSubmit={handleSearch}>
              <div className={`flex items-center gap-2 w-full rounded-full px-4 py-[7px] transition-colors duration-[450ms] ease-[cubic-bezier(0.22,0.8,0.2,1)] border ${scrolled ? "bg-black/[0.05] hover:bg-black/[0.07] focus-within:bg-black/[0.08] border-black/[0.08]" : "bg-white/[0.14] hover:bg-white/[0.2] focus-within:bg-white/[0.24] border-white/[0.22]"}`}>
                <svg width="16" height="16" className={`w-4 h-4 flex-shrink-0 transition-colors duration-[450ms] ease-[cubic-bezier(0.22,0.8,0.2,1)] ${scrolled ? "text-black/45" : "text-white/75"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => { loadIndex(); setSugOpen(true); }}
                  onChange={(e) => { loadIndex(); setSearchQuery(e.target.value); setSugOpen(true); setActiveSug(-1); }}
                  onKeyDown={onSearchKeyDown}
                  placeholder="Search"
                  aria-label="Discover stories and teams"
                  aria-expanded={sugOpen && hasSuggestions}
                  role="combobox"
                  aria-controls="discover-suggestions"
                  className={`w-full bg-transparent text-[13.5px] focus:outline-none ${scrolled ? "text-black placeholder:text-black/45" : "text-white placeholder:text-white/70"}`}
                />
              </div>
            </form>

            {sugOpen && hasSuggestions && (
              <div
                id="discover-suggestions"
                role="listbox"
                className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-black/10 overflow-hidden z-50 py-1"
              >
                {suggestions.teams.length > 0 && (
                  <p className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-medium">Teams</p>
                )}
                {suggestions.teams.map((t, i) => (
                  <Link prefetch={false}
                    key={t.s}
                    href={`/stories?team=${encodeURIComponent(t.s)}`}
                    role="option"
                    aria-selected={activeSug === i}
                    onClick={() => setSugOpen(false)}
                    className={`flex items-center gap-2.5 px-4 py-2 text-[13.5px] font-semibold text-black transition-colors ${activeSug === i ? "bg-[#0025CC]/10" : "hover:bg-[#0025CC]/[0.06]"}`}
                  >
                    {t.g && <img src={t.g} alt="" className="w-5 h-5 object-contain flex-shrink-0" />}
                    {t.n}
                  </Link>
                ))}

                {suggestions.posts.length > 0 && (
                  <p className="px-4 pt-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-medium border-t border-border mt-1">Stories</p>
                )}
                {suggestions.posts.map((p, i) => (
                  <Link prefetch={false}
                    key={p.s}
                    href={`/stories/${p.s}`}
                    role="option"
                    aria-selected={activeSug === suggestions.teams.length + i}
                    onClick={() => setSugOpen(false)}
                    className={`block px-4 py-2 text-[13px] text-black/85 leading-snug transition-colors ${activeSug === suggestions.teams.length + i ? "bg-[#0025CC]/10" : "hover:bg-[#0025CC]/[0.06]"}`}
                  >
                    {p.t}
                  </Link>
                ))}

                <button
                  type="button"
                  onClick={handleSearch}
                  className="w-full text-left px-4 py-2.5 mt-1 text-[12.5px] font-bold text-[#0025CC] border-t border-border hover:bg-[#0025CC]/[0.06] transition-colors"
                >
                  See all results for “{searchQuery.trim()}” →
                </button>
              </div>
            )}
          </div>

          {/* Row 1 right — utility links only */}
          <nav className="hidden lg:flex items-center gap-0.5 flex-shrink-0 -mx-3">
            {navLinks.map((link) => (
              <Link prefetch={false}
                key={link.label}
                href={link.href}
                className={`text-[13.5px] tracking-[0.01em] rounded-full px-3 py-1.5 transition-colors duration-[450ms] ease-[cubic-bezier(0.22,0.8,0.2,1)] ${scrolled ? "text-[#0b0b0f]/80 hover:text-[#0025CC] hover:bg-[#0025CC]/[0.07]" : "text-white/90 hover:text-white hover:bg-white/[0.12]"}`}
                style={{ fontFamily: "var(--font-display)", fontWeight: 700 /* nav uses the logo font (Jake 10/25) */ }}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Phone search — opens the menu sheet with its search field focused.
              focus() runs inside the tap handler so iOS raises the keyboard. */}
          <div className="lg:hidden flex items-center flex-shrink-0">
          <button
            type="button"
            className={`relative w-9 h-10 flex items-center justify-center transition-colors duration-[450ms] ease-[cubic-bezier(0.22,0.8,0.2,1)] ${scrolled ? "text-black/85 hover:text-black" : "text-white hover:text-white/80"}`}
            onClick={() => {
              markOpened("m:drawer");
              setMobileOpen(true);
              setMobileLeague(null);
              mobileSearchRef.current?.focus();
            }}
            aria-label="Search"
          >
            <svg width="22" height="22" className="w-[22px] h-[22px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>

          {/* Mobile hamburger — three absolutely centered bars so the open
              state forms a geometrically exact X with no stray pixels */}
          <button
            className="relative w-10 h-10"
            onClick={() => {
              markOpened("m:drawer");
              setMobileOpen(!mobileOpen);
              setMobileLeague(null);
            }}
            aria-label="Toggle menu"
          >
            <span className={`absolute left-2 block w-6 h-0.5 transition-all duration-300 ${scrolled ? "bg-[#0b0b0f]" : "bg-white"} ${mobileOpen ? "top-[19px] rotate-45" : "top-[12px]"}`} />
            <span className={`absolute left-2 top-[19px] block w-6 h-0.5 transition-all duration-300 ${scrolled ? "bg-[#0b0b0f]" : "bg-white"} ${mobileOpen ? "opacity-0 scale-x-0" : ""}`} />
            <span className={`absolute left-2 block w-6 h-0.5 transition-all duration-300 ${scrolled ? "bg-[#0b0b0f]" : "bg-white"} ${mobileOpen ? "top-[19px] -rotate-45" : "top-[26px]"}`} />
          </button>
          </div>
        </div>


      </header>

      {/* Desktop league row (Jake 11/13): outside the sticky header, so only the
          blue top bar stays pinned when you scroll. Invisible copies of the logo
          and the links hold the same three columns, so the leagues stay centred
          under the search bar exactly as before. */}
      <div className="hidden lg:block relative z-40 bg-[#F2F4F8] border-b border-black/[0.07]">
        <div className="w-full max-w-[1140px] mx-auto px-8 grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-12 items-center h-[44px]">
            <span aria-hidden="true" className="invisible flex items-center gap-2">
              <span className="block w-[28px] h-[28px]" />
              <span className="text-[27px] tracking-[-0.02em] leading-none" style={{ fontFamily: "var(--font-display)", fontWeight: 800, whiteSpace: "nowrap" }}>ColorWay Sports</span>
            </span>
              {/* League row (Jake 11/12): centred under the search bar so
                  logo / search / links and the leagues all share one centre line. */}
              <nav className="flex col-start-2 justify-self-center items-center gap-1 whitespace-nowrap">
                {/* League dropdowns */}
                {leagues.map((league) => (
                  <div
                    key={league.label}
                    className="relative"
                    onMouseEnter={() => handleMouseEnter(league.label)}
                    onMouseLeave={handleMouseLeave}
                  >
                    <button
                      className="text-[14px] font-bold text-[#0b0b0f]/85 transition-colors flex items-center gap-1 hover:text-[#0025CC] whitespace-nowrap rounded-full px-3 py-1.5 hover:bg-[#0025CC]/[0.07]"
                      style={{ "--league-accent": leagueColor(league.label), fontFamily: "var(--font-display)", fontWeight: 700 /* logo font (Jake 10/25) */ } as React.CSSProperties}
                      onClick={(e) => {
                        e.stopPropagation();
                        // Leagues with no team list go straight to their stories page
                        if (!hasDropdown(league)) {
                          window.location.href = league.storiesLink.href;
                          return;
                        }
                        markOpened(league.label);
                        setOpenDropdown(openDropdown === league.label ? null : league.label);
                        setOpenSub(null);
                      }}
                    >
                      {/* Text-only rail (Jake 11/12): league marks live inside each menu, not in the bar */}
                      {league.label}
                      {hasDropdown(league) && (
                        <svg width="12" height="12" className={`w-3 h-3 transition-transform duration-200 ${openDropdown === league.label ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      )}
                    </button>

                    {/* Dropdown — only for leagues with teams */}
                    {hasDropdown(league) && (
                      <div
                        // The last rail item ("More") sits at the right edge once the
                        // rail fills a 1024px screen; a centred 280px panel would hang
                        // off the page and add a horizontal scrollbar, so it right-aligns.
                        className={`absolute top-full ${league.label === "More" ? "right-0" : "left-1/2 -translate-x-1/2"} mt-2 max-w-[calc(100vw-2rem)] bg-white supports-[backdrop-filter]:bg-white/[0.96] backdrop-blur-xl rounded-2xl shadow-xl border border-black/10 overflow-hidden transition-all duration-200 origin-top ${
                          openDropdown === league.label
                            ? "opacity-100 scale-y-100 pointer-events-auto"
                            : "opacity-0 scale-y-95 pointer-events-none"
                        }`}
                        style={{ width: "310px", maxHeight: "420px" }}
                        onMouseEnter={() => handleMouseEnter(league.label)}
                        onMouseLeave={handleMouseLeave}
                      >
                        <div className="overflow-y-auto max-h-[420px] py-1">
                          {/* Stories link at the top, with the league logo */}
                          <Link prefetch={false}
                            href={league.storiesLink.href}
                            className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-bold text-orange hover:bg-orange/5 transition-colors border-b border-border"
                            onClick={() => setOpenDropdown(null)}
                          >
                            {league.leagueLogo && (openedMenus.has(league.label) ? (
                              <img src={league.leagueLogo} alt="" className="w-5 h-5 object-contain flex-shrink-0" />
                            ) : (
                              <span className="w-5 h-5 flex-shrink-0" />
                            ))}
                            {league.storiesLink.label}
                          </Link>
                          {/* Tracker under each league (Jake 11/12): replaces the "Uniform Trackers" links on the rail */}
                          {trackerLinks.filter((t) => t.league === league.label).map((t) => (
                            <div key={t.href} className="flex items-center border-b border-border">
                              <Link prefetch={false} href={t.href} className="flex-1 min-w-0 flex items-center gap-2 px-4 py-2.5 text-[13px] font-bold text-[#0b0b0f] whitespace-nowrap hover:text-[#0025CC] hover:bg-[#0025CC]/[0.05] transition-colors" onClick={() => setOpenDropdown(null)}>
                                <span className="w-5 h-5 flex-shrink-0 flex items-center justify-center" aria-hidden="true"><span className="w-2 h-2 rounded-full bg-[#E11D2E] shadow-[0_0_0_3px_rgba(225,29,46,0.18)]" /></span>
                                {t.league} Uniform Tracker
                              </Link>
                              <Link prefetch={false} href={t.calendar.href} className="pr-4 pl-1 py-2.5 text-[12px] font-semibold text-steel hover:text-[#0025CC] transition-colors" onClick={() => setOpenDropdown(null)}>{t.calendar.label}</Link>
                            </div>
                          ))}
                          {/* League uniform schedule hub (12/7): every team's uniform this week and all season. */}
                          {trackerLinks.filter((t) => t.league === league.label).map((t) => (
                            <Link prefetch={false} key={t.schedule} href={t.schedule} className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-bold text-[#0b0b0f] whitespace-nowrap border-b border-border hover:text-[#0025CC] hover:bg-[#0025CC]/[0.05] transition-colors" onClick={() => setOpenDropdown(null)}>
                              <span className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                              {t.league} Uniform Schedule
                            </Link>
                          ))}

                          {/* Divisions / conferences (11/19): each opens its page; "All Teams" opens the league page. */}
                          {(() => {
                            const hub = hubByNavLabel(league.label);
                            if (!hub) return null;
                            const groups = league.label === "CFB" ? [] : groupsOf(hub.key);
                            return (
                              <div className="border-b border-border px-4 pt-2.5 pb-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-black tracking-[0.14em] uppercase text-steel">{hub.groupWord === "Division" ? "Divisions" : "Conferences"}</span>
                                  <Link prefetch={false} href={hub.path} className="text-[12px] font-bold text-orange hover:underline whitespace-nowrap" onClick={() => setOpenDropdown(null)}>
                                    {`All ${hub.name} Teams →`}
                                  </Link>
                                </div>
                                {groups.length > 0 && (
                                  <div className="grid grid-cols-2 gap-x-3 mt-0.5">
                                    {groups.map((g) => (
                                      <Link prefetch={false} key={g.slug} href={groupPath(g)} className="py-1.5 text-[13px] font-semibold text-[#0b0b0f] hover:text-[#0025CC] transition-colors" onClick={() => setOpenDropdown(null)}>
                                        {g.name}
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })()}

                          {/* Teams (or, under Soccer, competitions with their clubs behind a caret) */}
                          {league.teams.map((team) => {
                            const clubs = league.subTeams?.[team];
                            const subOpen = openSub === team;
                            return (
                              <div key={team}>
                                <div
                                  className="flex items-center hover:bg-orange/5 transition-colors"
                                  onMouseEnter={() => clubs && setOpenSub(team)}
                                >
                                  <Link prefetch={false}
                                    href={teamHref(league.label, team)}
                                    className="flex items-center gap-2.5 px-4 py-2 text-[13px] text-gray-medium hover:text-orange transition-colors flex-1 min-w-0"
                                    onClick={() => setOpenDropdown(null)}
                                  >
                                    {teamLogos[team] && openedMenus.has(league.label) ? (
                                      <img src={teamLogos[team]} alt="" className="w-5 h-5 object-contain flex-shrink-0" />
                                    ) : (
                                      <span className="w-5 h-5 flex-shrink-0" />
                                    )}
                                    {team}
                                  </Link>
                                  {clubs && (
                                    <button
                                      type="button"
                                      aria-label={`Show ${team} ${league.label === "CFB" ? "schools" : "clubs"}`}
                                      aria-expanded={subOpen}
                                      // stopPropagation: the document click handler that closes
                                      // the dropdown on outside clicks would otherwise shut it.
                                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpenSub(subOpen ? null : team); }}
                                      className="px-3 py-2 text-gray-medium hover:text-orange transition-colors"
                                    >
                                      <svg width="12" height="12" className={`w-3 h-3 transition-transform duration-200 ${subOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                                      </svg>
                                    </button>
                                  )}
                                </div>
                                {clubs && subOpen && (
                                  <div className="bg-[#f7f9fc] border-y border-border py-1">
                                    {clubs.map((club) => (
                                      <Link prefetch={false}
                                        key={club}
                                        href={teamHref(league.label, club)}
                                        className="flex items-center gap-2.5 pl-9 pr-4 py-1.5 text-[12.5px] text-gray-medium hover:bg-orange/5 hover:text-orange transition-colors"
                                        onClick={() => { setOpenDropdown(null); setOpenSub(null); }}
                                      >
                                        {teamLogos[club] ? (
                                          <img src={teamLogos[club]} alt="" className="w-4 h-4 object-contain flex-shrink-0" />
                                        ) : (
                                          <span className="w-4 h-4 flex-shrink-0" />
                                        )}
                                        {club}
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {/* Extra series links (e.g., NASCAR under Racing) */}
                          {league.extraLinks?.map((l) => (
                            <Link prefetch={false}
                              key={l.label}
                              href={l.href}
                              className="block px-4 py-2.5 text-[13px] font-bold text-orange hover:bg-orange/5 transition-colors border-t border-border"
                              onClick={() => setOpenDropdown(null)}
                            >
                              {l.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </nav>
            <span aria-hidden="true" className="invisible flex items-center gap-0.5 -mx-3">
              {navLinks.map((link) => (
                <span key={link.label} className="text-[13.5px] tracking-[0.01em] px-3 py-1.5" style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>{link.label}</span>
              ))}
            </span>
        </div>
      </div>

      {/* Phone/tablet quick bar (Jake 11/4, ESPN app style): the three places
          a fan goes most, one tap from every page. Outside the sticky header (Jake 11/13 concept): it scrolls away and only the blue row stays pinned. Not pinned to the bottom of
          the screen, where Mediavine's sticky phone ad lives. */}
      {/* 12/3: five items with This Weekend. Full labels from 640px; on phones
          "Today" and "This Weekend" pair up (and "Weekend" under 375px) so the
          bar stays one 40px line at 390px. */}
      <nav className="lg:hidden bg-white border-b border-black/[0.08] flex justify-around h-[40px] items-stretch">
        {[
          { label: "Trackers", href: "/trackers" },
          { label: "My Teams", href: "/my-teams" },
          { label: "Today's Uniforms", phone: "Today", href: "/tonight" },
          { label: "This Weekend", short: "Weekend", href: "/weekend" },
          { label: "Stories", href: "/news" },
        ].map((l: { label: string; phone?: string; short?: string; href: string }) => (
          <Link prefetch={false} key={l.href} href={l.href} className="flex items-center whitespace-nowrap px-2 sm:px-3 max-[374px]:px-1.5 text-[13px] font-extrabold text-[#0b0b0f]" style={{ fontFamily: "var(--font-display)" }}>
            {l.phone || l.short ? (
              <>
                <span className="hidden sm:inline">{l.label}</span>
                <span className="sm:hidden max-[374px]:hidden">{l.phone ?? l.label}</span>
                <span className="hidden max-[374px]:inline">{l.short ?? l.phone}</span>
              </>
            ) : (
              l.label
            )}
          </Link>
        ))}
      </nav>


      {/* Mobile menu — frosted glass sheet that starts below the sticky header.
          z-50 so it wins over the sticky TrackerJumpNav (z-40) on long tracker
          posts; the drawer starts at top:60px (72px on sm+) so it never overlaps the header
          visually even though both share z-50. */}
      <div
        className={`fixed inset-x-0 bottom-0 top-[60px] sm:top-[72px] z-50 bg-white supports-[backdrop-filter]:bg-white/80 backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 overflow-y-auto ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex flex-col items-center gap-4 pt-10 pb-12">
          {/* Mobile search */}
          <form onSubmit={handleSearch} className="w-full max-w-[300px] mb-4">
            <div className="flex items-center border border-border rounded-lg overflow-hidden">
              <input
                ref={mobileSearchRef}
                type="search"
                enterKeyHint="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                aria-label="Search teams, jerseys and stories"
                className="flex-1 min-w-0 px-4 py-2.5 text-[16px] bg-transparent focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              <button type="submit" className="px-3 py-2.5 text-gray-medium hover:text-orange transition-colors">
                <svg width="20" height="20" className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </div>
          </form>

          {/* 11/12: one list, leagues first. Each league opens to its Uniform Tracker and
              calendars, then stories and teams (the separate tracker block above was a
              duplicate of this list). */}
          {/* League sections */}
          {leagues.map((league) => (
            <div key={league.label} className="w-full max-w-[300px]">
              {hasDropdown(league) ? (
                <>
                  <button
                    className="w-full text-xl font-medium text-black transition-colors flex items-center justify-center gap-2 hover:text-[var(--league-accent)]"
                    style={{ "--league-accent": leagueColor(league.label) } as React.CSSProperties}
                    onClick={() => { markOpened(`m:${league.label}`); setMobileLeague(mobileLeague === league.label ? null : league.label); setMobileSub(null); }}
                  >
                    {league.leagueLogo && (openedMenus.has("m:drawer") ? (
                      <img src={league.leagueLogo} alt="" className="w-[22px] h-[22px] object-contain flex-shrink-0" />
                    ) : (
                      <span className="w-[22px] h-[22px] flex-shrink-0" />
                    ))}
                    {league.label}
                    <svg width="16" height="16" className={`w-4 h-4 transition-transform duration-200 ${mobileLeague === league.label ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  <div
                    className={`overflow-hidden transition-all duration-300 ${
                      mobileLeague === league.label ? "max-h-[2000px] opacity-100 mt-2" : "max-h-0 opacity-0"
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1 pb-2">
                      {trackerLinks.filter((t) => t.league === league.label).map((t) => (
                        <div key={t.league} className="flex items-center gap-4 py-1.5">
                          <Link prefetch={false}
                            href={t.href}
                            className="flex items-center gap-2 text-[15px] font-bold text-black hover:text-orange transition-colors"
                            onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
                          >
                            {/* Red live dot (Jake 11/12 pick D): updated daily */}
                            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#E11D2E] shadow-[0_0_0_3px_rgba(225,29,46,0.18)]" />
                            {t.league} Uniform Tracker
                          </Link>
                          <Link prefetch={false}
                            href={t.calendar.href}
                            className="text-[13px] font-bold text-orange hover:text-orange/80 transition-colors"
                            onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
                          >
                            {t.calendar.label}
                          </Link>
                        </div>
                      ))}
                      {trackerLinks.filter((t) => t.league === league.label).map((t) => (
                        <Link prefetch={false}
                          key={t.schedule}
                          href={t.schedule}
                          className="text-[15px] font-bold text-black hover:text-orange transition-colors py-1.5"
                          onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
                        >
                          {t.league} Uniform Schedule
                        </Link>
                      ))}
                      <Link prefetch={false}
                        href={league.storiesLink.href}
                        className="flex items-center gap-2 text-sm font-bold text-orange hover:text-orange/80 transition-colors py-1.5"
                        onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
                      >
                        {league.leagueLogo && (openedMenus.has(`m:${league.label}`) ? (
                          <img src={league.leagueLogo} alt="" className="w-4 h-4 object-contain" />
                        ) : (
                          <span className="w-4 h-4" />
                        ))}
                        {league.storiesLink.label}
                      </Link>
                      {/* Divisions / conferences (11/19), same as the desktop menu. */}
                      {(() => {
                        const hub = hubByNavLabel(league.label);
                        if (!hub) return null;
                        const groups = league.label === "CFB" ? [] : groupsOf(hub.key);
                        return (
                          <div className="flex flex-col items-center py-1">
                            <Link prefetch={false} href={hub.path} className="text-sm font-bold text-orange py-1.5" onClick={() => { setMobileOpen(false); setMobileLeague(null); }}>
                              {`All ${hub.name} Teams & ${hub.groupWord === "Division" ? "Divisions" : "Conferences"}`}
                            </Link>
                            {groups.length > 0 && (
                              <div className="flex flex-wrap justify-center gap-1.5 max-w-[300px] py-1">
                                {groups.map((g) => (
                                  <Link prefetch={false} key={g.slug} href={groupPath(g)} className="inline-flex items-center min-h-[44px] rounded-full border border-border bg-white px-3.5 text-[14px] font-semibold text-black" onClick={() => { setMobileOpen(false); setMobileLeague(null); }}>
                                    {g.name}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                      {league.teams.map((team) => {
                        const clubs = league.subTeams?.[team];
                        const subOpen = mobileSub === team;
                        return (
                        <div key={team} className="flex flex-col items-center">
                          <div className="flex items-center">
                            <Link prefetch={false}
                              href={teamHref(league.label, team)}
                              className="flex items-center gap-2 text-sm text-gray-medium hover:text-orange transition-colors py-1"
                              onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
                            >
                              {teamLogos[team] && (openedMenus.has(`m:${league.label}`) ? (
                                <img src={teamLogos[team]} alt="" className="w-4 h-4 object-contain" />
                              ) : (
                                <span className="w-4 h-4" />
                              ))}
                              {team}
                            </Link>
                            {clubs && (
                              <button
                                type="button"
                                aria-label={`Show ${team} ${league.label === "CFB" ? "schools" : "clubs"}`}
                                aria-expanded={subOpen}
                                onClick={() => setMobileSub(subOpen ? null : team)}
                                className="px-2 py-1 text-gray-medium hover:text-orange transition-colors"
                              >
                                <svg width="12" height="12" className={`w-3 h-3 transition-transform duration-200 ${subOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                                </svg>
                              </button>
                            )}
                          </div>
                          {subOpen && clubs?.map((club) => (
                            <Link prefetch={false}
                              key={club}
                              href={teamHref(league.label, club)}
                              className="flex items-center gap-2 text-[13px] text-gray-medium hover:text-orange transition-colors py-1"
                              onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
                            >
                              {teamLogos[club] && (
                                <img src={teamLogos[club]} alt="" className="w-3.5 h-3.5 object-contain" />
                              )}
                              {club}
                            </Link>
                          ))}
                        </div>
                        );
                      })}
                      {league.extraLinks?.map((l) => (
                        <Link prefetch={false}
                          key={l.label}
                          href={l.href}
                          className="text-sm font-bold text-orange hover:text-orange/80 transition-colors py-1.5"
                          onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
                        >
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <Link prefetch={false}
                  href={league.storiesLink.href}
                  className="flex items-center justify-center gap-2 text-xl font-medium text-black hover:text-orange transition-colors"
                  onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
                >
                  {league.leagueLogo && (openedMenus.has("m:drawer") ? (
                    <img src={league.leagueLogo} alt="" className="w-[22px] h-[22px] object-contain flex-shrink-0" />
                  ) : (
                    <span className="w-[22px] h-[22px] flex-shrink-0" />
                  ))}
                  {league.label}
                </Link>
              )}
            </div>
          ))}
          {/* Divider */}
          <hr className="w-16 border-border my-2" />

          {/* Regular nav links — matches desktop order */}
          {navLinks.map((link) => (
            <Link prefetch={false}
              key={link.label}
              href={link.href}
              className="text-xl font-medium text-black hover:text-orange transition-colors"
              onClick={() => { setMobileOpen(false); setMobileLeague(null); }}
            >
              {link.label}
            </Link>
          ))}

        </div>
      </div>
    </>
  );
}
