// Affiliate links, the tasteful version (Jake 11/5).
//
// History: every affiliate link came off the site on 2026-09-10 because the
// big "Shop" buttons and cards looked cringy. They come back here as small
// plain-text lines only, built at render time so nothing is baked into the
// markdown. To turn a placement off, flip its switch below (or AFFILIATES.on
// for all of them) and redeploy. The markdown never changes.
//
// Rules: at most one link per jersey, at most one HOMAGE line per post, never
// inside the game tables, weekly "what are they wearing" boxes or trackers.
// One exception: Jake 12/13/2026 allowed jersey-name links on the main NFL
// tracker's game cards (/stories/nfl-uniform-tracker-2026 only) as a one-month
// test, in the "Version 2" style he picked (review-screens/jersey-links-mockup-12-13/
// card-name-2.jpg): the jersey's name, "Vikings White ↗", no "Shop" wording.
// Review mid-January 2027 (Impact sub-id "nfl-tracker-card"). The 32
// team tracker pages (/nfl-tracker/[team]) and every other tracker still have none.
// Every link is rel="sponsored nofollow noopener" target="_blank", and every
// page that carries one shows AFFILIATE_DISCLOSURE.

import uniformRecords from "@/content/data/uniform-records-2026.json";

export const AFFILIATES = {
  /** Master switch. false = no affiliate link anywhere on the site. */
  on: true,
  /** "Get this jersey at Fanatics" under the Jersey of the Day (page + homepage card). */
  jotd: true,
  /** One "Shop the ..." line per jersey on NFL, MLB, NBA and NHL team schedule posts. */
  schedulePosts: true,
  /** One HOMAGE vintage tee line on the throwback/history posts in HOMAGE_POSTS. */
  homage: true,
  /** One "Shop ... at BreakingT" line on the news/history posts in BREAKINGT_POSTS. */
  breakingt: true,
  /** One "Shop the ..." line per pick on the gift-guide posts in SHOP_LIST_POSTS. */
  giftGuides: true,
  /** Jersey-name links on the main NFL tracker's game cards (Jake 12/13 one-month test). */
  trackers: true,
};

export const on = (k: Exclude<keyof typeof AFFILIATES, "on">) => AFFILIATES.on && AFFILIATES[k];

export const AFFILIATE_REL = "sponsored nofollow noopener";
export const AFFILIATE_DISCLOSURE = "We may earn a commission if you buy through links on this page.";

// ── Fanatics (Impact) ─────────────────────────────────────────────────────
// The same deep-link format the site used before 9/10 (and scripts/affiliate-link.mjs):
// subId1 names the page so Impact's "Performance by Sub ID" report can say
// which pages sell.
const FANATICS_IMPACT = "https://fanatics.93n6tx.net/5kZn3j";

const subId = (s: string) => s.replace(/[^a-z0-9-]/gi, "").slice(0, 60);

export const fanaticsSearchUrl = (query: string) =>
  `https://www.fanatics.com/search?query=${encodeURIComponent(query.toLowerCase())}`;

/** Impact deep link to a fanatics.com URL, or to a Fanatics search for `target`. */
export function fanaticsHref(page: string, target: string): string {
  const dest = /^https?:\/\//i.test(target) ? target : fanaticsSearchUrl(target);
  return `${FANATICS_IMPACT}?subId1=${subId(page)}&u=${encodeURIComponent(dest)}`;
}

// ── HOMAGE (Impact, 8%) ───────────────────────────────────────────────────
// Same deep-link format as Fanatics. If this is ever emptied, HOMAGE lines
// point straight at homage.com, earn nothing, and carry
// data-affiliate="homage-pending" so they are easy to find.
const HOMAGE_IMPACT = "https://homage.sjv.io/L0Lz9Z";

export function homageHref(page: string, collection: string): string {
  const dest = `https://www.homage.com/collections/${collection}`;
  return HOMAGE_IMPACT ? `${HOMAGE_IMPACT}?subId1=${subId(page)}&u=${encodeURIComponent(dest)}` : dest;
}

/** Throwback/history posts where a HOMAGE line genuinely fits. Collection
 *  slugs are homage.com/collections/<slug>, each checked live on 11/5. */
export const HOMAGE_POSTS: Record<string, { team: string; collection: string }> = {
  "phillies-throwback-uniform-history-2026": { team: "Phillies", collection: "philadelphia-phillies" },
  "ravens-uniform-history-every-jersey": { team: "Ravens", collection: "baltimore-ravens" },
  "giants-vintage-white-eagles-commanders-2026": { team: "Giants", collection: "new-york-giants" },
  "jets-classic-throwback-uniform-field-week-7-2026": { team: "Jets", collection: "new-york-jets" },
  "seahawks-white-throwback-uniforms-2027": { team: "Seahawks", collection: "seattle-seahawks" },
  "saints-60th-anniversary-logo-2026": { team: "Saints", collection: "new-orleans-saints" },
  "cavs-throwback-jerseys-game-6-pistons-2026-playoffs": { team: "Cavaliers", collection: "cleveland-cavaliers" },
  "timberwolves-new-uniforms-june-7-2026-throwback-prediction": { team: "Timberwolves", collection: "minnesota-timberwolves" },
  "athletics-125th-anniversary-patch-elephant-logo-2026": { team: "A's", collection: "athletics" },
  "49ers-80th-anniversary-patch-2026": { team: "49ers", collection: "san-francisco-49ers" },
  "knicks-1973-vs-2026-championship-uniforms-compared": { team: "Knicks", collection: "new-york-knicks" },
  "miami-heat-logo-and-jersey-history": { team: "Heat", collection: "miami-heat" },
};

const LINK_STYLE = "color: inherit; text-decoration: underline; text-underline-offset: 2px;";

/** One HOMAGE line, placed just before the FAQ (or the "More ... Coverage"
 *  links, or the end of the post). Returns the html unchanged for any post
 *  not in HOMAGE_POSTS. */
export function addHomageLine(html: string, slug: string): { html: string; added: number } {
  const p = HOMAGE_POSTS[slug];
  if (!on("homage") || !p) return { html, added: 0 };
  const pending = HOMAGE_IMPACT ? "" : ' data-affiliate="homage-pending"';
  const line =
    `<p class="cw-aff" style="font-size: 0.85em; color: #57607a; margin: 1.6em 0;">` +
    `HOMAGE makes <a href="${homageHref(slug, p.collection)}" rel="${AFFILIATE_REL}" target="_blank"${pending} style="${LINK_STYLE}">licensed vintage-style ${p.team} tees</a>. ` +
    `First order there? Code AFF15 works for new customers (not on HOMAGE x Starter).</p>`;
  return { html: beforeFaq(html, line), added: 1 };
}

/** Puts `line` just before the FAQ or "More ... Coverage" heading, else at the end. */
function beforeFaq(html: string, line: string): string {
  const at = html.search(/<h2[^>]*>\s*(Frequently Asked Questions|More [^<]*Coverage)/);
  return at > 0 ? html.slice(0, at) + line + html.slice(at) : html + line;
}

// ── BreakingT (Refersion, 10%, approved 11/18) ────────────────────────────
// Officially licensed shirts about players and viral moments. The rfsn code
// goes on any breakingt.com URL; Refersion's own help page ("What are
// SubIDs") documents an optional &subid= (alphanumeric, hyphens OK), so the
// page slug rides along for per-page reporting.
const BREAKINGT_RFSN = "9408677.d1e2b7";

export function breakingtHref(page: string, path: string): string {
  const url = new URL(path, "https://breakingt.com");
  url.searchParams.set("rfsn", BREAKINGT_RFSN);
  url.searchParams.set("subid", subId(page));
  return url.toString();
}

/** News/history posts where a BreakingT collection genuinely matches the
 *  team. Paths are breakingt.com collections, each listed in the store's live
 *  collections sitemap on 11/30 and matched to the team by its product pages
 *  (the Bergeron shirt checked in stock). Never schedule posts or trackers, and
 *  never a post that already has a HOMAGE line. */
// BreakingT's NFL shirts are NFLPA (player) licensed and grouped by city
// ("Detroit Football"), so the NFL lines say "player shirts". Its NBA range
// is thin (no Knicks or Warriors team match), so no NBA posts for now.
const BT_DETROIT = { path: "/collections/detroit-football-gear", text: "Shop Lions player shirts at BreakingT" };
const BT_CHICAGO = { path: "/collections/chicago-football-gear", text: "Shop Bears player shirts at BreakingT" };

export const BREAKINGT_POSTS: Record<string, { path: string; text: string }> = {
  "why-do-the-lions-wear-honolulu-blue": BT_DETROIT,
  "why-do-the-lions-wear-1934-throwbacks-on-thanksgiving": BT_DETROIT,
  "lions-bears-thanksgiving-what-they-wore-2026": BT_DETROIT,
  "why-bears-wear-gsh-on-sleeves": BT_CHICAGO,
  "why-do-the-bears-have-an-89-patch-on-their-jerseys": BT_CHICAGO,
  "bills-cold-front-uniform-dolphins-salute-to-service-2026": { path: "/collections/buffalo-football-gear", text: "Shop Bills player shirts at BreakingT" },
  "why-did-browns-wear-all-brown-sunday-night-football-alpha-dawg-2026": { path: "/collections/cleveland-football-gear", text: "Shop Browns player shirts at BreakingT" },
  "steelers-broncos-black-friday-what-they-wore-2026": { path: "/collections/pittsburgh-football-gear", text: "Shop Steelers player shirts at BreakingT" },
  "eagles-kelly-green-games-2026": { path: "/collections/philadelphia-football-gear", text: "Shop Eagles player shirts at BreakingT" },
  "why-do-the-packers-wear-a-g-on-their-helmets": { path: "/collections/green-bay-football-gear", text: "Shop Packers player shirts at BreakingT" },
  "why-cowboys-uniform-colors-do-not-match": { path: "/collections/dallas-football-gear", text: "Shop Cowboys player shirts at BreakingT" },
  "florida-basketball-throwback-uniforms-2026": { path: "/collections/florida-gators-gear", text: "Shop Florida Gators shirts at BreakingT" },
  "bruins-retire-patrice-bergeron-number-37-dec-1-2026": { path: "/products/patrice-bergeron-37", text: "Shop the Patrice Bergeron 37 shirt at BreakingT" },
};

/** One BreakingT line, same look and place as the HOMAGE line. */
export function addBreakingtLine(html: string, slug: string): { html: string; added: number } {
  const p = BREAKINGT_POSTS[slug];
  if (!on("breakingt") || !p || (on("homage") && HOMAGE_POSTS[slug]) || /uniform-schedule|tracker/.test(slug)) {
    return { html, added: 0 };
  }
  const line =
    `<p class="cw-aff" style="font-size: 0.85em; color: #57607a; margin: 1.6em 0;">` +
    `<a href="${breakingtHref(slug, p.path)}" rel="${AFFILIATE_REL}" target="_blank" style="${LINK_STYLE}">${p.text}</a></p>`;
  return { html: beforeFaq(html, line), added: 1 };
}

// ── Team schedule posts ───────────────────────────────────────────────────

const shopLine = (href: string, text: string, extraStyle = "") =>
  `<a href="${href}" rel="${AFFILIATE_REL}" target="_blank" style="${LINK_STYLE}${extraStyle}">${text}</a>`;

const strip = (s: string) =>
  s.replace(/<[^>]+>/g, "").replace(/&#x26;|&amp;/g, "&").replace(/&#x27;|&#39;|&rsquo;/g, "'").trim();

// NBA/NHL Uniform Closet cards that are real, buyable jerseys this season.
// Event cards (Winter Classic, a dated game) and "None Announced"/"Retired"
// thirds get no link.
function closetJersey(label: string, league: string): string | null {
  if (/none|not |retired|dormant|status open|last season/i.test(label)) return null;
  if (league === "nba") {
    const m = label.match(/^(Association|Icon|Statement|City|Classic|Specter) Edition$/);
    return m ? `${m[1]} Edition` : null;
  }
  if (label === "Home" || label === "Away") return label.toLowerCase();
  if (/^Hometown Remix/.test(label)) return "Hometown Remix";
  if (/(Third|Alternate)/.test(label) && !/ and /.test(label)) return label.replace(/\s*\(.*\)\s*$/, "");
  return null;
}

// NFL/MLB jersey sections: one h2 per jersey ("Navy at Soldier Field (7 Games)",
// "Kelly Green (Weeks 9 and 16, Confirmed)", "Home Pinstripes"). Anything that
// is the schedule grid, the FAQ, an explainer or a question gets no link.
const SKIP_H2 =
  /schedule|week by week|frequently|coverage|bottom line|^(the )?(how|why|what|is|will|every)\b|\?|question|wrinkle|helmet|fans get|sample week|postseason|glance|rotation|works|road team|home team|does not|only real|count|sitting in the closet|retired|dormant|playbook|explained|closet|cap\b/i;
// Checked in this order, so "Home White Pinstripes" is the pinstripe jersey
// and "Royal-Blue Alternate" is royal blue, not blue.
const COLORS = [
  "pinstripe", "kelly green", "midnight green", "powder blue", "royal blue", "columbia blue", "honolulu blue",
  "vegas gold", "royal", "white", "navy", "black", "red", "green", "blue", "gold", "gray", "grey", "orange", "teal",
  "purple", "silver", "cream", "maroon", "burgundy", "brown", "yellow", "aqua",
];

function sectionJersey(heading: string): string | null {
  const h = heading.replace(/^the\s+/i, "");
  if (SKIP_H2.test(h)) return null;
  const l = h.toLowerCase().replace(/-/g, " ");
  if (/rivalries/.test(l)) return "Rivalries jersey";
  if (/city connect/.test(l)) return "City Connect jersey";
  if (/color rush/.test(l)) return "Color Rush jersey";
  const year = l.match(/\b(19\d\d|20[01]\d)\b/);
  if (/throwback/.test(l)) return `${year ? year[1] + " " : ""}throwback jersey`;
  const color = COLORS.find((c) => new RegExp(`\\b${c}s?\\b`).test(l));
  const alt = /alternate/.test(l) ? " alternate" : "";
  if (color === "pinstripe") return "pinstripe jersey";
  if (!color) return null; // "On the Road", "Two Home Games in London": no single jersey to name
  const name = color === "grey" ? "gray" : color === "honolulu blue" ? "Honolulu Blue" : color;
  return `${name}${alt} jersey`;
}

/**
 * NBA Uniform Closet photos: the photo itself and a "Shop this jersey" line
 * under its caption go to Fanatics. Since Nov 18 the photos sit above the text
 * shop lines and a tap only enlarged them; phone clicks per 100 views fell
 * from about 6 to 1. ImageZoom skips images inside a link.
 * Off unless CLOSET_PHOTO_LINKS=1 (preview) until Jake approves.
 */
function linkClosetPhotos(
  closet: string,
  o: { slug: string; league: string; team: string; nickname: string },
): string {
  if (o.league !== "nba") return closet;
  return closet.replace(
    /(<figure [^>]*>)(<img [^>]*>)(<figcaption [^>]*>)([^<]*?(?:&middot;|&#xB7;|\u00b7)\s*)(Association|Icon|Statement|City|Classic|Specter)(<\/figcaption>)/g,
    (_all, fig: string, img: string, cap: string, color: string, ed: string, capEnd: string) => {
      const href = fanaticsHref(o.slug, `${o.team} ${ed} Edition jersey`);
      const a = `<a href="${href}" rel="${AFFILIATE_REL}" target="_blank" aria-label="Shop the ${o.nickname} ${ed} Edition jersey at Fanatics" style="display: block; text-decoration: none;">`;
      const shop = `<div style="margin-top: 6px; font-size: 0.78em; font-weight: 700;">${shopLine(href, "Shop this jersey")}</div>`;
      return fig + a + img + "</a>" + cap + color + ed + capEnd + shop;
    },
  );
}

/**
 * Adds one small "Shop the <team> <jersey>" text line per jersey to a team
 * schedule post. NBA/NHL: inside each Uniform Closet card. NFL/MLB: at the end
 * of each jersey's own section. Duplicate jerseys (navy at home, navy in
 * Miami) get one link, on the first section.
 */
export function addScheduleShopLinks(
  html: string,
  o: { slug: string; league: string; team: string; nickname: string },
): { html: string; added: number } {
  // League hubs (nfl-uniform-schedule-2026 etc.) are not one team's closet.
  if (!on("schedulePosts") || /^(nfl|mlb|nba|nhl)-uniform-schedule/.test(o.slug)) return { html, added: 0 };
  let added = 0;
  const seen = new Set<string>();

  if (o.league === "nba" || o.league === "nhl") {
    const start = html.indexOf("Uniform Closet for");
    if (start < 0) return { html, added };
    const end = html.indexOf("<h2", start);
    const closet = html.slice(start, end < 0 ? undefined : end);
    const out = closet.replace(
      /(<div style="[^"]*letter-spacing: 1\.5px; opacity: 0\.85;">)([^<]*)(<\/div><div [^>]*>)([\s\S]*?)(<\/div><\/div>)/g,
      (all, a: string, label: string, b: string, body: string, close: string) => {
        // "Penguins Gold Third" reads "Shop the Penguins Gold Third jersey", not "Penguins Penguins".
        const j = closetJersey(strip(label).replace(new RegExp(`^${o.nickname}\\s+`), ""), o.league);
        if (!j || seen.has(j)) return all;
        seen.add(j);
        added++;
        const href = fanaticsHref(o.slug, `${o.team} ${j} jersey`);
        const link = `<div style="margin-top: 10px; font-size: 0.8em; font-weight: 700;">${shopLine(href, `Shop the ${o.nickname} ${j} jersey`)}</div>`;
        return a + label + b + body + "</div>" + link + close.slice("</div>".length);
      },
    );
    return { html: html.slice(0, start) + linkClosetPhotos(out, o) + (end < 0 ? "" : html.slice(end)), added };
  }

  // NFL / MLB: split on h2 and append a line to each jersey section.
  const parts = html.split(/(?=<h2\b)/);
  const out = parts.map((sec) => {
    const m = sec.match(/^<h2\b[^>]*>([\s\S]*?)<\/h2>/);
    if (!m) return sec;
    const j = sectionJersey(strip(m[1]));
    // One link per jersey: "orange alternate" and "orange" are the same shirt to a shopper.
    const key = j?.replace(/ alternate/, "");
    if (!j || !key || seen.has(key)) return sec;
    seen.add(key);
    added++;
    const href = fanaticsHref(o.slug, `${o.team} ${j}`);
    return (
      sec.replace(/\s+$/, "") +
      `\n<p class="cw-aff" style="font-size: 0.85em; font-weight: 600; color: #3a4a68; margin: 0.8em 0 1.6em;">${shopLine(href, `Shop the ${o.nickname} ${j} at Fanatics`)}</p>\n`
    );
  });
  return { html: out.join(""), added };
}

// ── Gift guides ───────────────────────────────────────────────────────────
// Posts whose whole point is "which jersey to buy". Each pick is its own h3 in
// the markdown; this map names the h3 (exact text) and the Fanatics search for
// it. The line "Shop the <h3> at Fanatics" goes at the end of that pick's
// section, so the markdown stays link-free and one switch turns them off.
// One link per jersey; headings not in the map (and the FAQ) get nothing.
export const SHOP_LIST_POSTS: Record<string, Record<string, string>> = {
  "best-jerseys-to-give-as-gifts-2026": {
    "Los Angeles Chargers Powder Blue Jersey": "Los Angeles Chargers powder blue jersey",
    "Chicago Bears Rivalries Jersey": "Chicago Bears Rivalries jersey",
    "Kansas City Chiefs Red Jersey": "Kansas City Chiefs red jersey",
    "New York Giants Blue Home Jersey": "New York Giants royal blue home jersey",
    "Minnesota Timberwolves Icon Edition Swingman Jersey": "Minnesota Timberwolves Icon Edition Swingman jersey",
    "Philadelphia 76ers Icon Edition Swingman Jersey": "Philadelphia 76ers Icon Edition Swingman jersey",
    "Los Angeles Lakers Icon Edition Swingman Jersey": "Los Angeles Lakers Icon Edition Swingman jersey",
    "Chicago Blackhawks Red Home Jersey": "Chicago Blackhawks red home jersey",
    "Pittsburgh Penguins Hometown Remix Jersey": "Pittsburgh Penguins Hometown Remix jersey",
    "Tampa Bay Lightning Blue Home Jersey": "Tampa Bay Lightning blue home jersey",
    "Montreal Canadiens Red Home Jersey": "Montreal Canadiens red home jersey",
    "UCLA Bruins Powder Blue Jersey": "UCLA Bruins light blue football jersey",
    "USC Trojans Cardinal Jersey": "USC Trojans cardinal football jersey",
    "Michigan Wolverines Navy Jersey": "Michigan Wolverines navy football jersey",
    "LSU Tigers White Jersey": "LSU Tigers white football jersey",
    "Los Angeles Dodgers Home White Jersey": "Los Angeles Dodgers home white jersey",
    "Chicago Cubs Home Pinstripe Jersey": "Chicago Cubs home pinstripe jersey",
    "New York Mets Black Alternate Jersey": "New York Mets black alternate jersey",
    "New York Rangers Centennial Jersey": "New York Rangers Centennial jersey",
    "Seattle Seahawks Rivalries Jersey": "Seattle Seahawks Rivalries jersey",
  },
  "black-friday-jerseys-2026-new-jerseys-graded": {
    "Utah Mammoth Winter Classic Jersey": "Utah Mammoth Winter Classic jersey",
    "Pittsburgh Penguins Hometown Remix Jersey": "Pittsburgh Penguins Hometown Remix jersey",
    "Washington Capitals Hometown Remix Jersey": "Washington Capitals Hometown Remix jersey",
    "Calgary Flames Hometown Remix Jersey": "Calgary Flames Hometown Remix jersey",
    "Buffalo Sabres Hometown Remix Jersey": "Buffalo Sabres Hometown Remix jersey",
    "Colorado Avalanche Winter Classic Jersey": "Colorado Avalanche Winter Classic jersey",
    "Chicago Bears Rivalries Jersey": "Chicago Bears Rivalries jersey",
    "Houston Texans HOUSTON/US Rivalries Jersey": "Houston Texans Rivalries jersey",
    "Tennessee Titans Music City Rivalries Jersey": "Tennessee Titans Rivalries jersey",
    "Jacksonville Jaguars Bold City Rivalries Jersey": "Jacksonville Jaguars Rivalries jersey",
    "Detroit Lions Rivalries Jersey": "Detroit Lions Rivalries jersey",
    "Atlanta Braves City Connect Jersey": "Atlanta Braves City Connect jersey",
    "San Diego Padres City Connect Jersey": "San Diego Padres City Connect jersey",
    "Milwaukee Brewers Wisco City Connect Jersey": "Milwaukee Brewers City Connect jersey",
    "Pittsburgh Pirates City Connect Jersey": "Pittsburgh Pirates City Connect jersey",
  },
};

export function addShopListLinks(html: string, slug: string): { html: string; added: number } {
  const picks = SHOP_LIST_POSTS[slug];
  if (!on("giftGuides") || !picks) return { html, added: 0 };
  let added = 0;
  const seen = new Set<string>();
  const out = html.split(/(?=<h[23]\b)/).map((sec) => {
    const m = sec.match(/^<h3\b[^>]*>([\s\S]*?)<\/h3>/);
    const name = m ? strip(m[1]) : "";
    const query = picks[name];
    if (!query || seen.has(name)) return sec;
    seen.add(name);
    added++;
    return (
      sec.replace(/\s+$/, "") +
      `\n<p class="cw-aff" style="font-size: 0.85em; font-weight: 600; color: #3a4a68; margin: 0.8em 0 1.6em;">${shopLine(fanaticsHref(slug, query), `Shop the ${name} at Fanatics`)}</p>\n`
    );
  });
  return { html: out.join(""), added };
}

/** Jersey of the Day link target: the entry's own product URL when set,
 *  else a Fanatics search for the team and jersey name. */
export function jotdShopHref(
  e: { date: string; team: string; jerseyName: string; shopUrl?: string; shopQuery?: string },
  placement: "jotd" | "home",
): string {
  const page = placement === "home" ? `home-jotd-${e.date}` : `jotd-${e.date}`;
  const query = e.shopQuery ?? `${e.team} ${e.jerseyName.replace(/\s*\(.*?\)\s*/g, " ").trim()} jersey`;
  return fanaticsHref(page, e.shopUrl ?? query);
}

/** MLB schedule posts: team and nickname from the title ("New York Yankees Jerseys & Uniforms 2026"). */
export function teamFromTitle(title: string): { team: string; nickname: string } | null {
  const team = title.match(/^(.+?) (Jerseys|Uniforms?)\b/)?.[1];
  if (!team) return null;
  const two = ["Red Sox", "White Sox", "Blue Jays"].find((n) => team.endsWith(n));
  return { team, nickname: two ?? team.split(" ").slice(-1)[0] };
}

// ── Cyber Week (Jake 11/25) ─────────────────────────────────────────────────
// ONE small text line pointing at our deals page, on the Jersey of the Day and
// the 32 NFL team schedule posts. Shows only inside the window (US Eastern,
// inclusive) and disappears by itself afterwards.
export const CYBER_WEEK = {
  start: "2026-11-25",
  end: "2026-11-30",
  href: "/stories/black-friday-cyber-monday-jersey-deals-2026",
  text: "Black Friday week: where the jersey sales are, and the ones we would buy",
};

export function cyberWeekActive(now = new Date()): boolean {
  if (!AFFILIATES.on) return false;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
  return today >= CYBER_WEEK.start && today <= CYBER_WEEK.end;
}

// ── NFL tracker game cards (Jake 12/13 one-month test) ──────────────────────
// Under each side of a Direction 5 card on the main NFL tracker, the jersey's
// name is the link: "Vikings White ↗". Names come from the Uniform Records
// data (content/data/uniform-records-2026.json, built by
// scripts/build-uniform-records.mjs from its JERSEY_NAMES table), keyed by the
// card's jersey photo. A photo with no record yet (an unplayed new look) gets
// no link, so does anything in NO_TRACKER_LINK. Added at render time; the
// markdown never changes, and the card keeps its height before and after
// hydration (plain server HTML, no script).
const TRACKER_CARD_SLUG = "nfl-uniform-tracker-2026";
const TRACKER_CARD_SUBID = "nfl-tracker-card";

/** Jersey photos that get no link: patch or anniversary variants and newer
 *  one-off specials we cannot be sure Fanatics sells. When unsure, list it. */
export const NO_TRACKER_LINK = new Set([
  "49ers-white-80th", // regular white with the 80th season patch
  "49ers-scarlet-80th", // regular scarlet with the 80th season patch
  "saints-gameday-gold",
  "rams-classic-sol",
  "ravens-purple-rising",
  "browns-alpha-dawg",
  "chargers-gold-charger-power",
  "chargers-navy-super-chargers",
]);

type TrackerJersey = { team: string; nickname: string; name: string };
let trackerJerseys: Map<string, TrackerJersey> | null = null;
function trackerJersey(key: string): TrackerJersey | undefined {
  if (!trackerJerseys) {
    trackerJerseys = new Map();
    for (const t of uniformRecords.teams) {
      for (const c of t.combos) {
        if (c.jerseyKey && c.jerseyName && !trackerJerseys.has(c.jerseyKey)) {
          trackerJerseys.set(c.jerseyKey, { team: t.name, nickname: t.nickname, name: c.jerseyName });
        }
      }
    }
  }
  return trackerJerseys.get(key);
}

/** "Pat Patriot red throwback" -> "Pat Patriot Red Throwback"; leaves "HOUSTON/US" and "Nor'easter" alone. */
const titleCase = (s: string) =>
  s.split(/\s+/).map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// One side of a D5 card: the jersey photo, then the team label and the
// helmet · jersey · pants line, then the icon row's wrapper. The tempered
// [\s\S] never crosses into the next side's photo.
const SIDE = /(nfl-tracker-jerseys\/([a-z0-9-]+?)(?:-cut)?\.(?:webp|jpe?g|png)"(?:(?!nfl-tracker-jerseys\/)[\s\S])*?<p data-uni[^>]*>(?:(?!nfl-tracker-jerseys\/)[\s\S])*?<\/p>\s*<div style="margin-top:\s*auto;\s*width:\s*100%;?">)/g;

export function addTrackerCardLinks(html: string, slug: string): { html: string; added: number } {
  if (!on("trackers") || slug !== TRACKER_CARD_SLUG) return { html, added: 0 };
  let added = 0;
  const out = html.replace(SIDE, (all, _m: string, key: string) => {
    const j = NO_TRACKER_LINK.has(key) ? undefined : trackerJersey(key);
    if (!j) return all;
    const name = titleCase(j.name);
    // Short label so it fits on one line: any throwback reads "Patriots Throwback"
    // (Jake's wording); the Fanatics search below still uses the full name.
    const label = /throwback/i.test(name)
      ? `${j.nickname} Throwback`
      : name.startsWith(`${j.nickname} `) ? name : `${j.nickname} ${name}`;
    const href = fanaticsHref(TRACKER_CARD_SUBID, `${j.team} ${name} jersey`);
    added++;
    return (
      all +
      `<div style="text-align: center;"><a href="${href}" rel="${AFFILIATE_REL}" target="_blank"` +
      ` aria-label="${escapeHtml(`Buy the ${label} jersey at Fanatics (opens in a new tab)`)}"` +
      ` style="display: inline-block; margin: 7px 0 0; padding: 3px 2px; color: #ffffff; font-size: 12.5px; line-height: 1.2; font-weight: 700; letter-spacing: 0.2px; text-decoration: none;">` +
      `${escapeHtml(label)}<span aria-hidden="true" style="margin-left: 3px; opacity: 0.6; font-weight: 600;">&#8599;</span></a></div>`
    );
  });
  return { html: out, added };
}
