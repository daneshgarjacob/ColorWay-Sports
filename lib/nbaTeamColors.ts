// The 30 NBA clubs' official colors, keyed by the repo's NBA team slug
// (same slugs as lib/teamLogos.ts and content/data/winter-schedules.json).
//
// Moved verbatim from scripts/gen-nba-color-cards.py (which still keeps its own
// copy for the color-card renders). Order matters: the first color is the
// club's primary.

export type NbaColor = { name: string; hex: string };
export type NbaTeamColors = { name: string; colors: NbaColor[] };

export const NBA_TEAM_COLORS: Record<string, NbaTeamColors> = {
  "atlanta-hawks": { name: "Atlanta Hawks", colors: [{ name: "Torch Red", hex: "#C8102E" }, { name: "Legacy Yellow", hex: "#FDB927" }, { name: "Infinity Black", hex: "#000000" }, { name: "Granite Gray", hex: "#9EA2A2" }] },
  "boston-celtics": { name: "Boston Celtics", colors: [{ name: "Green", hex: "#007A33" }, { name: "Gold", hex: "#BA9653" }, { name: "Black", hex: "#000000" }, { name: "White", hex: "#FFFFFF" }] },
  "brooklyn-nets": { name: "Brooklyn Nets", colors: [{ name: "Black", hex: "#000000" }, { name: "White", hex: "#FFFFFF" }] },
  "charlotte-hornets": { name: "Charlotte Hornets", colors: [{ name: "Teal", hex: "#00788C" }, { name: "Purple", hex: "#1D1160" }, { name: "Gray", hex: "#A1A1A4" }] },
  "chicago-bulls": { name: "Chicago Bulls", colors: [{ name: "Red", hex: "#CE1141" }, { name: "Black", hex: "#000000" }, { name: "White", hex: "#FFFFFF" }] },
  "cleveland-cavaliers": { name: "Cleveland Cavaliers", colors: [{ name: "Wine", hex: "#860038" }, { name: "Gold", hex: "#FDBB30" }, { name: "Navy", hex: "#041E42" }] },
  "dallas-mavericks": { name: "Dallas Mavericks", colors: [{ name: "Royal Blue", hex: "#00538C" }, { name: "Navy", hex: "#002B5E" }, { name: "Silver", hex: "#B8C4CA" }] },
  "denver-nuggets": { name: "Denver Nuggets", colors: [{ name: "Midnight Blue", hex: "#0E2240" }, { name: "Sunshine Yellow", hex: "#FEC524" }, { name: "Flatirons Red", hex: "#8B2131" }, { name: "Skyline Blue", hex: "#1D428A" }] },
  "detroit-pistons": { name: "Detroit Pistons", colors: [{ name: "Royal Blue", hex: "#1D42BA" }, { name: "Red", hex: "#C8102E" }, { name: "Chrome", hex: "#BEC0C2" }] },
  "golden-state-warriors": { name: "Golden State Warriors", colors: [{ name: "Warriors Blue", hex: "#1D428A" }, { name: "California Golden Yellow", hex: "#FFC72C" }] },
  "houston-rockets": { name: "Houston Rockets", colors: [{ name: "Red", hex: "#CE1141" }, { name: "Black", hex: "#000000" }, { name: "Silver", hex: "#C4CED4" }] },
  "indiana-pacers": { name: "Indiana Pacers", colors: [{ name: "Navy", hex: "#002D62" }, { name: "Gold", hex: "#FDBB30" }, { name: "Cool Gray", hex: "#BEC0C2" }] },
  "la-clippers": { name: "LA Clippers", colors: [{ name: "Naval Blue", hex: "#0C2340" }, { name: "Ember Red", hex: "#C8102E" }, { name: "Pacific Blue", hex: "#1D428A" }] },
  "los-angeles-lakers": { name: "Los Angeles Lakers", colors: [{ name: "Purple", hex: "#552583" }, { name: "Gold", hex: "#FDB927" }, { name: "Black", hex: "#000000" }] },
  "memphis-grizzlies": { name: "Memphis Grizzlies", colors: [{ name: "Memphis Midnight", hex: "#12173F" }, { name: "Beale Street Blue", hex: "#5D76A9" }, { name: "Gold", hex: "#F5B112" }] },
  "miami-heat": { name: "Miami Heat", colors: [{ name: "Red", hex: "#98002E" }, { name: "Black", hex: "#000000" }, { name: "Yellow", hex: "#F9A01B" }] },
  "milwaukee-bucks": { name: "Milwaukee Bucks", colors: [{ name: "Good Land Green", hex: "#00471B" }, { name: "Cream City Cream", hex: "#EEE1C6" }, { name: "Great Lakes Blue", hex: "#0077C0" }] },
  "minnesota-timberwolves": { name: "Minnesota Timberwolves", colors: [{ name: "Midnight Blue", hex: "#0C2340" }, { name: "Aurora Green", hex: "#78BE20" }, { name: "Lake Blue", hex: "#236192" }, { name: "Moonlight Grey", hex: "#9EA2A2" }] },
  "new-orleans-pelicans": { name: "New Orleans Pelicans", colors: [{ name: "Navy", hex: "#0C2340" }, { name: "Gold", hex: "#85714D" }, { name: "Red", hex: "#C8102E" }] },
  "new-york-knicks": { name: "New York Knicks", colors: [{ name: "Blue", hex: "#006BB6" }, { name: "Orange", hex: "#F58426" }, { name: "Silver", hex: "#BEC0C2" }] },
  "oklahoma-city-thunder": { name: "Oklahoma City Thunder", colors: [{ name: "Thunder Blue", hex: "#007AC1" }, { name: "Sunset", hex: "#EF3B24" }, { name: "Navy", hex: "#002D62" }, { name: "Yellow", hex: "#FDBB30" }] },
  "orlando-magic": { name: "Orlando Magic", colors: [{ name: "Blue", hex: "#0077C0" }, { name: "Black", hex: "#000000" }, { name: "Silver", hex: "#C4CED4" }] },
  "philadelphia-76ers": { name: "Philadelphia 76ers", colors: [{ name: "Blue", hex: "#006BB6" }, { name: "Red", hex: "#ED174C" }, { name: "Navy", hex: "#002B5C" }] },
  "phoenix-suns": { name: "Phoenix Suns", colors: [{ name: "Purple", hex: "#1D1160" }, { name: "Orange", hex: "#E56020" }, { name: "Black", hex: "#000000" }] },
  "portland-trail-blazers": { name: "Portland Trail Blazers", colors: [{ name: "Red", hex: "#E03A3E" }, { name: "Black", hex: "#000000" }, { name: "White", hex: "#FFFFFF" }] },
  "sacramento-kings": { name: "Sacramento Kings", colors: [{ name: "Purple", hex: "#5A2D81" }, { name: "Silver", hex: "#63727A" }, { name: "Black", hex: "#000000" }] },
  "san-antonio-spurs": { name: "San Antonio Spurs", colors: [{ name: "Silver", hex: "#C4CED4" }, { name: "Black", hex: "#000000" }, { name: "White", hex: "#FFFFFF" }] },
  "toronto-raptors": { name: "Toronto Raptors", colors: [{ name: "Red", hex: "#CE1141" }, { name: "Black", hex: "#000000" }, { name: "Silver", hex: "#A1A1A4" }, { name: "Gold", hex: "#B4975A" }] },
  "utah-jazz": { name: "Utah Jazz", colors: [{ name: "Purple", hex: "#4E008E" }, { name: "Black", hex: "#000000" }, { name: "Sky Blue", hex: "#79A3DC" }] },
  "washington-wizards": { name: "Washington Wizards", colors: [{ name: "Navy", hex: "#002B5C" }, { name: "Red", hex: "#E31837" }, { name: "Silver", hex: "#C4CED4" }] },
};

function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

// A club color dark enough to carry white text: the first listed color that
// passes, so the Spurs (silver first) get black and the Lakers keep purple.
export function nbaAccent(slug: string, fallback = "#0a1f4d"): string {
  const t = NBA_TEAM_COLORS[slug];
  if (!t) return fallback;
  return t.colors.find((c) => luminance(c.hex) < 0.18)?.hex ?? fallback;
}
