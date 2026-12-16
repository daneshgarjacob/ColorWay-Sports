import { NBAEXP_LV_COLORS, NBAEXP_LV_NAME, NBAEXP_SEA_COLORS, NBAEXP_SEA_LOGO, NBAEXP_SEA_NAME, optionName, type Poll } from "./polls";

// The "Share My Picks" message on /nba-expansion-vote, built from the option
// names on the ballots (lib/votes/polls.ts). Pure, so it reads the same on
// every device:
//
//   My picks for the NBA's new teams: Las Vegas Jacks in black and gold.
//   Seattle SuperSonics in green and gold, with the Sonics Classic (1975-1995).
//   What are yours? https://www.colorwaysports.com/nba-expansion-vote
//
// Any poll not voted on yet is left out; with no votes at all it returns null.

export const NBAEXP_VOTE_URL = "https://www.colorwaysports.com/nba-expansion-vote";
export const NBAEXP_POLLS: Poll[] = [NBAEXP_LV_NAME, NBAEXP_LV_COLORS, NBAEXP_SEA_NAME, NBAEXP_SEA_COLORS, NBAEXP_SEA_LOGO];

export type ExpansionPicks = Partial<Record<string, string>>; // poll id -> option key

const label = (poll: Poll, key: string | undefined): string | null => {
  const o = key ? poll.options?.find((x) => x.key === key) : undefined;
  return o ? optionName(o) : null;
};

// "Something Else" / "Something New" / "A Brand-New Name" / "A Brand-New Logo"
const OPEN_KEYS = new Set(["something-else", "something-new", "new-name", "new-logo"]);

/** "Black And Gold" -> "black and gold"; "Green And Gold (1967-1995, 2001-2008)" -> "green and gold". */
const colorPhrase = (name: string) => name.replace(/\s*\(.*\)\s*$/, "").toLowerCase();

/**
 * "The Space Needle Logo (1995-2001)" -> "Space Needle logo (1995-2001)";
 * "The First Logos (1967-1975)" -> "first logos (1967-1975)";
 * "The Sonics Classic (1975-1995)" -> "Sonics Classic logo (1975-1995)".
 */
const logoPhrase = (name: string) => {
  const s = name
    .replace(/^The /, "")
    .replace(/\bLogos?\b/g, (m) => m.toLowerCase())
    .replace(/^(First|Last)\b/, (m) => m.toLowerCase());
  if (/\blogos?\b/.test(s)) return s;
  const i = s.indexOf(" (");
  return i < 0 ? `${s} logo` : `${s.slice(0, i)} logo${s.slice(i)}`;
};

function citySentence(
  city: string,
  namePoll: Poll,
  colorPoll: Poll,
  logoPoll: Poll | null,
  picks: ExpansionPicks
): string | null {
  const nameKey = picks[namePoll.id];
  const colorKey = picks[colorPoll.id];
  const logoKey = logoPoll ? picks[logoPoll.id] : undefined;
  const name = label(namePoll, nameKey);
  const colors = label(colorPoll, colorKey);
  const logo = logoPoll ? label(logoPoll, logoKey) : null;
  if (!name && !colors && !logo) return null;

  // Subject: "Las Vegas Jacks", "a brand-new name for Seattle", "a different name for Las Vegas", or the city alone.
  let subject = city;
  let nameIsPhrase = false;
  if (name && nameKey) {
    if (nameKey === "new-name") {
      subject = `a brand-new name for ${city}`;
      nameIsPhrase = true;
    } else if (OPEN_KEYS.has(nameKey)) {
      subject = `a different name for ${city}`;
      nameIsPhrase = true;
    } else subject = `${city} ${name}`;
  }

  let out = subject;
  if (colors && colorKey) {
    const c = OPEN_KEYS.has(colorKey) ? "new colors" : colorPhrase(colors);
    out += `${nameIsPhrase ? "," : ""} in ${c}`;
  }
  if (logo && logoKey) {
    out += OPEN_KEYS.has(logoKey) ? ", with a brand-new logo" : `, with the ${logoPhrase(logo)}`;
  }
  return `${out.charAt(0).toUpperCase()}${out.slice(1)}.`;
}

export function expansionShareText(picks: ExpansionPicks): string | null {
  const parts = [
    citySentence("Las Vegas", NBAEXP_LV_NAME, NBAEXP_LV_COLORS, null, picks),
    citySentence("Seattle", NBAEXP_SEA_NAME, NBAEXP_SEA_COLORS, NBAEXP_SEA_LOGO, picks),
  ].filter(Boolean);
  if (!parts.length) return null;
  return `My picks for the NBA's new teams: ${parts.join(" ")} What are yours? ${NBAEXP_VOTE_URL}`;
}
