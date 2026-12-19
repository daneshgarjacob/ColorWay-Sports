import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";

// Read with fs, not a JSON import: JSON module imports in next.config.ts break on
// Vercel's Node (needs import attributes), which failed the 2026-10-02 deploy.
const nhlTeams = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "content/data/nhl-teams.json"), "utf8"),
);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  turbopack: {
    root: __dirname,
  },
  // The "what are they wearing today" surfaces read our own confirmation data at
  // request time (lib/mlbConfirmed.ts, lib/mlbTonight.ts): the homepage band, the
  // /mlb-tracker/<team> tonight block and the schedule posts' wear answers. Those
  // JSON files live under scripts/, which nothing imported before, so file tracing
  // would not ship them and every surface would silently fall back to "expected"
  // in production while we already had the uniform confirmed. Both globs are kept
  // narrow per the Next 16 guidance on trace size.
  // public/ is served by the CDN; story pages must never bundle it (2026-10-02:
  // a stray dynamic public path pushed the stories function to 356 MB > 250 MB).
  // The homepage is fully static; its NHL zone reads the sweater-tile folder at
  // build time only, so it never needs public/ in its function either.
  outputFileTracingExcludes: {
    "/": ["public/**/*"],
    "/stories": ["public/**/*"],
    "/stories/[slug]": ["public/**/*"],
    // The embed widget reads content/ only and references images by URL.
    "/embed/[league]/[team]": ["public/**/*"],
  },
  outputFileTracingIncludes: {
    "/*": ["scripts/mlb-confirmed/**/*.json", "scripts/mlb-slate/**/*.json"],
    // nhlTileExists() lists this folder at render time. Pages re-rendered by ISR
    // (the homepage) run without public/, so every sweater fell back to a plain
    // swatch dot. Ship just this one folder (~6 MB) with the functions that read it.
    "/": ["public/images/posts/nhl-daily-tracker/*"],
    "/nhl-tracker": ["public/images/posts/nhl-daily-tracker/*"],
    "/nhl-tracker/*": ["public/images/posts/nhl-daily-tracker/*"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      // Every page stays unframeable EXCEPT the embed widget documents at
      // /embed/<league>/<team>, which exist to be iframed by other sites.
      // (A later header cannot unset X-Frame-Options, so the widget paths are
      // excluded from this rule rather than overridden.)
      {
        source: "/((?!embed/[^/]+/[^/]+$).*)",
        headers: [{ key: "X-Frame-Options", value: "DENY" }],
      },
      {
        source: "/embed/:league/:team",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors *" },
          // The card is a thin per-team document; keep it out of the index.
          // Its links still pass, and the snippet carries a plain link too.
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
      // Team and league logos change almost never, but public/ files default to
      // max-age=0, so every page view re-requested them (2026-10: 26M edge
      // requests). A week of browser cache; a replaced logo shows within 7 days
      // (rename the file if it must change sooner).
      {
        source: "/logos/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // ads.txt is served by Mediavine so the list of ad buyers stays current on
      // its own. Our copied file went out of date three times (Oct, Dec 9, Dec 18)
      // and each time new buyers could not bid until we refreshed it by hand.
      {
        source: "/ads.txt",
        destination:
          "https://adstxt.mediavine.com/sites/248fd8c4-77fb-4142-acb9-6610f6e7c3ea/ads.txt",
        permanent: true,
      },
      // Seven 2026-27 schedule posts were published on 2026-08-26 under bare
      // nicknames, then renamed the same afternoon so they carry their city
      // ("heat" -> "miami-heat"). The originals were live long enough to be
      // crawled, so they redirect rather than 404. See [[team-uniform-quick-links]].
      ...[
        ["hockey-club", "utah-mammoth"],
        ["heat", "miami-heat"],
        ["kraken", "seattle-kraken"],
        ["wild", "minnesota-wild"],
        ["jazz", "utah-jazz"],
        ["magic", "orlando-magic"],
        ["thunder", "oklahoma-city-thunder"],
      ].map(([from, to]) => ({
        source: `/stories/${from}-uniform-schedule-2026-27`,
        destination: `/stories/${to}-uniform-schedule-2026-27`,
        permanent: true,
      })),
      // NHL team calendars live at /nhl-tracker/<nickname> (same scheme as the MLB,
      // NFL and NBA calendars), but people and links reach for the full club name:
      // /nhl-tracker/utah-mammoth 404'd on 2026-10-02. Every full slug now
      // redirects to its nickname key. Table: content/data/nhl-teams.json.
      ...Object.values(
        (nhlTeams as { teams: Record<string, { slug: string; key: string }> }).teams,
      )
        .filter((t) => t.slug !== t.key)
        .map((t) => ({
          source: `/nhl-tracker/${t.slug}`,
          destination: `/nhl-tracker/${t.key}`,
          permanent: true,
        })),
      // ⚠️ DO NOT add a redirect for /ads.txt. Tried it 2026-08-19 (301 to
      // adstxt.mediavine.com) and it silently did NOT match — /ads.txt returned 404 in
      // production while every other rule in this array kept working. The docs say
      // redirects are checked before the filesystem, but a source with a file
      // extension did not resolve here. ads.txt is served as a real file from
      // public/ads.txt instead; see the header comment in that file for how to refresh it.
      // 2026-08-18: 12 thin NBA team scorebug one-offs consolidated into the ranked hub.
      // Each earned 0-2 clicks per 90 days and the hub already carried the same grade and
      // analysis for every team, so nothing was lost. Images are shared and stay in place.
      {
        source: "/stories/blazers-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/bulls-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/jazz-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/knicks-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/lakers-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/mavericks-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/nets-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/nuggets-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/pelicans-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/raptors-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/suns-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      {
        source: "/stories/wizards-scorebug-2026",
        destination: "/stories/every-nba-local-tv-scorebug-2026-ranked",
        permanent: true,
      },
      // GSC 7/18: stray external links use /posts/<slug>; our pattern is /stories/<slug>
      {
        source: "/posts/:slug",
        destination: "/stories/:slug",
        permanent: true,
      },
      // GSC 7/18: crawled slug variant of the Ravens iridescent rumors post
      {
        source: "/stories/ravens-iridescent-rumors-2026",
        destination: "/stories/ravens-uniform-rumors-iridescent-2026",
        permanent: true,
      },
      // GSC 7/28: old slug for the Rangers/Globe Life roof-status post
      {
        source: "/stories/globe-life-field-roof-status-2026",
        destination: "/stories/rangers-roof-open-globe-life-field-2026",
        permanent: true,
      },
      // 8/12: Midnight Navy was published as its own post the morning Denver
      // announced it, then merged into the full Broncos uniform-schedule post.
      // Single-uniform posts measured ~0 clicks at position 9-14; the schedule
      // posts sit at 2-3. One deep URL per team.
      {
        source: "/stories/broncos-midnight-navy-2026",
        destination: "/stories/broncos-uniform-schedule-2026",
        permanent: true,
      },
      // 8/13: the all-pewter post was folded into the Buccaneers schedule page
      // the same way. Schedule queries are what earn; a single-uniform post
      // would have orphaned against it.
      {
        source: "/stories/buccaneers-pewter-uniforms-2026",
        destination: "/stories/buccaneers-uniform-schedule-2026",
        permanent: true,
      },
      // 8/13: I duplicated an existing Netflix scorebug review. The new Field of
      // Dreams redesign coverage was folded into the original URL and this 301s.
      {
        source: "/stories/netflix-mlb-scorebug-2026",
        destination: "/stories/netflix-mlb-scorebug-2026-review",
        permanent: true,
      },
      // 2026-12-05: three pairs of posts split one search each (GSC 11/7-12/4).
      // The weaker page's best content was merged into the survivor, which
      // keeps its URL; the retired file lives on in git history.
      // "nba christmas jerseys 2026": the April leak review (really the Specter
      // Edition) folds into the Christmas Day game-by-game page.
      {
        source: "/stories/nba-christmas-jerseys-2026-leaked",
        destination: "/stories/nba-christmas-day-jerseys-2026",
        permanent: true,
      },
      // "knicks specter jersey": the Nov 29 debut story folds into the explainer.
      {
        source: "/stories/knicks-specter-jersey-debut-hawks-2026",
        destination: "/stories/knicks-specter-edition-jersey-2026-27",
        permanent: true,
      },
      // "warriors specter jersey": the April leak review (slug says Christmas,
      // but the Warriors wear white on Christmas) folds into the explainer.
      {
        source: "/stories/warriors-christmas-jersey-2026",
        destination: "/stories/warriors-specter-edition-jersey-2026-27",
        permanent: true,
      },
      // Old WordPress URLs -- redirect to homepage
      {
        source: "/wp-content/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/wp-admin/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/wp-login.php",
        destination: "/",
        permanent: true,
      },
      {
        source: "/wp-includes/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/xmlrpc.php",
        destination: "/",
        permanent: true,
      },
      // Old WordPress feed and category URLs
      {
        source: "/category/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/comments/feed",
        destination: "/",
        permanent: true,
      },
      {
        source: "/feed",
        destination: "/",
        permanent: true,
      },
      {
        source: "/wp-:slug.php",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
