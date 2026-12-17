// Fan votes (components/BracketVote.tsx, components/FavoriteVote.tsx, app/api/votes).
//
// Every vote the API accepts must be for a poll listed here, so a stray or
// made-up item id is a 404, not a new row. A poll closes at `closesAt` (UTC);
// after that the API still answers GET but refuses new votes.
//
// Two kinds of poll:
//
// - Head-to-head (no `options`): two choices, A and B, stored in the `votes`
//   table. The markdown places one with
//     <div data-cw-vote="tg26:r1-m1" data-a="Cowboys 1960s Classic" data-b="Rams Fearsome White"></div>
//
// - Pick one of many (`options` listed): each option has a stable key, which is
//   what gets stored (table `poll_votes`), plus the name and image the vote box
//   shows. The markdown places one with
//     <div data-cw-poll="tg26:favorite"></div>

export const CHOICES = ["A", "B"] as const;
export type Choice = (typeof CHOICES)[number];
export const isChoice = (c: unknown): c is Choice => c === "A" || c === "B";

// An option is one of three kinds. The kind only changes how the ballot draws
// it; every kind stores just its `key`, so the API and the tables never care.
//
// - image (the default, no `kind`): a uniform photo with team + look, as in the
//   Thanksgiving vote.
// - text: a name or a written description, no picture.
// - swatch: a set of colors (hex), drawn as color chips next to the label.
// - logo: a label with a small picture (a logo file, or a crop of a real,
//   freely licensed photo) drawn as a thumbnail at the start of the row. Any
//   `credit` is listed under the ballot.

type OptionBase = {
  /** Stored in the database; never rename once votes exist. */
  key: string;
  /** Optional short line under the label (text and swatch options). */
  note?: string;
};

export type ImageOption = OptionBase & { kind?: "image"; team: string; look: string; img: string; alt: string };
export type TextOption = OptionBase & { kind: "text"; label: string };
export type SwatchOption = OptionBase & { kind: "swatch"; label: string; colors: string[] };

/** Credit for a picture: a licensed photo ("Photo: author / license") or a logo shown for commentary. */
export type ImageCredit =
  | { author: string; url: string; license: string; licenseUrl: string; what?: string }
  | { commentary: string };
export type LogoOption = OptionBase & {
  kind: "logo";
  label: string;
  img: string;
  alt: string;
  width: number;
  height: number;
  credit?: ImageCredit;
};

export type PollOption = ImageOption | TextOption | SwatchOption | LogoOption;

/** Options drawn as list rows (anything but the uniform photo grid). */
export const isRowOption = (o: PollOption): o is TextOption | SwatchOption | LogoOption =>
  o.kind === "text" || o.kind === "swatch" || o.kind === "logo";

export type Poll = {
  id: string;
  closesAt: string;
  options?: PollOption[];
  /** The question, shown as the ballot heading and used as its accessible name. */
  question?: string;
};

/** The name a ballot shows for an option ("Cowboys 1960s Classic Throwback", "Jacks"). */
export const optionName = (o: PollOption) => (isRowOption(o) ? o.label : `${o.team} ${o.look}`);

// Best NFL Thanksgiving Uniforms, 2026. The four Round 1 head-to-head polls
// closed Saturday night, November 21 (04:59 UTC Sunday). Their rows stay in the
// database; the post no longer shows them. They stay listed so GET still works.
const TG26_R1_CLOSE = "2026-11-22T04:59:00Z";

// The one vote that replaced the bracket rounds: favorite of all eight, open
// until Wednesday, November 25, 11:59 p.m. Eastern (= 04:59 UTC Thursday).
const TG26_IMG = "/images/posts/best-nfl-thanksgiving-uniforms-bracket-2026";
export const TG26_FAVORITE: Poll = {
  id: "tg26:favorite",
  closesAt: "2026-11-26T04:59:00Z",
  options: [
    {
      key: "cowboys-classic",
      team: "Cowboys",
      look: "1960s Classic Throwback",
      img: `${TG26_IMG}/cowboys-classic.jpg`,
      alt: "Cowboys 1960s Classic throwback: white helmet with a single navy star, navy jersey with white shoulders and stars",
    },
    {
      key: "lions-1934",
      team: "Lions",
      look: "1934 Throwback",
      img: `${TG26_IMG}/lions-1934-throwback.jpg`,
      alt: "Lions player in the 1934 throwback: Honolulu blue jersey, silver pants and silver helmet, Thanksgiving 2025",
    },
    {
      key: "cowboys-double-star-white",
      team: "Cowboys",
      look: "Double-Star White",
      img: `${TG26_IMG}/cowboys-double-star-white.jpg`,
      alt: "Dez Bryant modeling the Cowboys Double-Star white Color Rush uniform with navy star shoulders",
    },
    {
      key: "bears-orange",
      team: "Bears",
      look: "Orange Throwback",
      img: `${TG26_IMG}/bears-orange-2004.jpg`,
      alt: "Bears defensive lineman in the orange throwback jersey at Dallas on Thanksgiving 2004",
    },
    {
      key: "packers-1967",
      team: "Packers",
      look: "1967 Throwback",
      img: `${TG26_IMG}/packers-1967-throwback-2003.jpg`,
      alt: "Brett Favre in the Packers 1967 throwback at Detroit on Thanksgiving 2003",
    },
    {
      key: "lions-wolf-gray",
      team: "Lions",
      look: "Wolf Gray",
      img: `${TG26_IMG}/lions-wolf-gray.jpg`,
      alt: "Lions player in the wolf gray Color Rush uniform for Thanksgiving 2022",
    },
    {
      key: "panthers-all-blue",
      team: "Panthers",
      look: "All Blue",
      img: `${TG26_IMG}/panthers-all-blue.jpg`,
      alt: "Luke Kuechly modeling the Panthers all-blue Color Rush uniform, head to toe in Panther blue",
    },
    {
      key: "rams-fearsome-white",
      team: "Rams",
      look: "Fearsome White",
      img: `${TG26_IMG}/rams-fearsome-white.jpg`,
      alt: "A Rams player modeling the Fearsome White uniform: white jersey with royal numbers and a royal stripe over the shoulder, white pants, royal helmet with white horns and a white facemask",
    },
  ],
};

// NBA expansion fan vote (app/nba-expansion-vote). Las Vegas and Seattle are
// reported (12/16/2026), not awarded, so every option here is a fan idea.
// Open until Wednesday, March 31, 2027, 11:59 p.m. Eastern (EDT = 03:59 UTC April 1).
const NBAEXP_CLOSE = "2027-04-01T03:59:00Z";
const text = (key: string, label: string, note?: string): TextOption => ({ kind: "text", key, label, ...(note ? { note } : {}) });
const swatch = (key: string, label: string, colors: string[], note?: string): SwatchOption => ({
  kind: "swatch",
  key,
  label,
  colors,
  ...(note ? { note } : {}),
});

export const NBAEXP_LV_NAME: Poll = {
  id: "nbaexp:lv-name",
  closesAt: NBAEXP_CLOSE,
  question: "What should the Las Vegas team be called?",
  options: [
    text("jacks", "Jacks", "A group that bid for the team filed this trademark in 2025"),
    text("vipers", "Vipers"),
    text("scorpions", "Scorpions"),
    text("outlaws", "Outlaws"),
    text("neon", "Neon"),
    text("high-rollers", "High Rollers"),
    text("nighthawks", "Nighthawks"),
    text("silver-kings", "Silver Kings"),
    text("wild-cards", "Wild Cards"),
    text("something-else", "Something Else"),
  ],
};

export const NBAEXP_LV_COLORS: Poll = {
  id: "nbaexp:lv-colors",
  closesAt: NBAEXP_CLOSE,
  question: "What colors should Las Vegas wear?",
  options: [
    swatch("black-gold", "Black And Gold", ["#111111", "#C9A227"]),
    swatch("neon-pink-teal", "Neon Pink And Teal", ["#FF2E93", "#00A6A6"]),
    swatch("red-black", "Red And Black", ["#C8102E", "#111111"]),
    swatch("sand-turquoise", "Desert Sand And Turquoise", ["#D8B98A", "#30B5B0"]),
    swatch("silver-black", "Silver And Black", ["#A5ACAF", "#111111"]),
    text("something-else", "Something Else"),
  ],
};

export const NBAEXP_SEA_NAME: Poll = {
  id: "nbaexp:sea-name",
  closesAt: NBAEXP_CLOSE,
  question: "What should the Seattle team be called?",
  options: [text("supersonics", "SuperSonics"), text("sonics", "Sonics"), text("new-name", "A Brand-New Name")],
};

// Palettes checked 12/16 against the Seattle Times (July 6, 1995: red and bronze
// added, green darkened), ESPN Page 2 and the Everett Herald (2001: back to the
// green and gold of the founding seasons) and Wikipedia (1995 change; 2001-02
// through 2007-08 green and gold). Hex values are close matches for display,
// not official codes.
export const NBAEXP_SEA_COLORS: Poll = {
  id: "nbaexp:sea-colors",
  closesAt: NBAEXP_CLOSE,
  question: "Which colors should Seattle wear?",
  options: [
    swatch("green-gold", "Green And Gold (1967-1995, 2001-2008)", ["#00653A", "#FFC200"]),
    swatch("green-red-bronze", "Dark Green, Red And Bronze (1995-2001)", ["#00472B", "#B32D2E", "#A87B4F"]),
    text("something-new", "Something New"),
  ],
};

// SuperSonics logo pictures, shared by the logo ballot and the "Every
// SuperSonics Logo" strip on /nba-expansion-vote. Sourced the way the site's
// logo stories already do it: Wikimedia Commons files with the license checked
// on the file page and credited, plus the 1995 logo file the '90s logo ranking
// already uses ("shown for commentary"). No free-to-use picture of the
// 1975-1995 skyline logo was found, so that era stays words only.
const SONICS_IMG = "/images/posts/seattle-supersonics-logo-and-uniform-history";
export const SONICS_LOGO_PICS = {
  // Crop of the SEATTLE SUPER SONICS wordmark on the cover of the January 9,
  // 1972 program vs. the Celtics. Seattle Municipal Archives via Flickr, CC BY 2.0
  // (FlickreviewR passed).
  "logo-1967": {
    img: `${SONICS_IMG}/sonics-wordmark-program-1972.jpg`,
    width: 590,
    height: 200,
    alt: "The SEATTLE SUPER SONICS wordmark from a 1972 Sonics game program: SONICS in tall, swooping white letters with SEATTLE SUPER stacked at the left",
    credit: {
      what: "Wordmark on a 1972 program",
      author: "Seattle Municipal Archives",
      url: "https://commons.wikimedia.org/wiki/File:Sonics_program,_1972_(38824601622).jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
  },
  // Same file and alt text as best-90s-nba-logos-ranked and the Sonics history story.
  "logo-1995": {
    img: "/images/posts/best-90s-nba-logos-ranked/sonics-1995.png",
    width: 400,
    height: 362,
    alt: "Seattle SuperSonics 1995-2001 logo: the Space Needle standing in for the letter I in a bronze and red SONICS wordmark on a green oval, with a basketball at the top of the needle",
    credit: { commentary: "Team logo, shown for commentary" },
  },
  // Crop of a sign over KeyArena's courtside entrance, photographed December
  // 2004. "Seattle Sonics Entrance" by mikecpeck via Flickr, CC BY 2.0
  // (FlickreviewR passed).
  "logo-2001": {
    img: `${SONICS_IMG}/sonics-logo-2001-sign-2004.jpg`,
    width: 480,
    height: 522,
    alt: "A green and gold Seattle Sonics sign at KeyArena, 2004: SEATTLE over SONICS in gold block letters, EST. 1967, and a white S wrapped around a gold basketball",
    credit: {
      what: "Sign at KeyArena, 2004",
      author: "mikecpeck",
      url: "https://commons.wikimedia.org/wiki/File:Seattle_Sonics_Entrance.jpg",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    },
  },
} satisfies Record<string, { img: string; width: number; height: number; alt: string; credit: ImageCredit }>;

const logo = (key: keyof typeof SONICS_LOGO_PICS, label: string): LogoOption => ({ kind: "logo", key, label, ...SONICS_LOGO_PICS[key] });

// Labels feed the share text (lib/votes/nbaExpansionShare.ts); keys are stored
// votes and must never change. Eras and details from the Seattle Times, July 6,
// 1995 ("three logos during its first seven years", the 1995 logo the first
// change in 20 years) and the Post-Intelligencer (1975: the skyline against a
// basketball); the strip above the ballot carries the one-line descriptions.
export const NBAEXP_SEA_LOGO: Poll = {
  id: "nbaexp:sea-logo",
  closesAt: NBAEXP_CLOSE,
  question: "Which SuperSonics logo should come back?",
  options: [
    logo("logo-1967", "The First Logos (1967-1975)"),
    text("logo-1975", "The Sonics Classic (1975-1995)", "The Seattle skyline against a basketball"),
    logo("logo-1995", "The Space Needle Logo (1995-2001)"),
    logo("logo-2001", "The Last Seattle Logo (2001-2008)"),
    text("new-logo", "A Brand-New Logo"),
  ],
};

export const POLLS: Poll[] = [
  { id: "tg26:r1-m1", closesAt: TG26_R1_CLOSE },
  { id: "tg26:r1-m2", closesAt: TG26_R1_CLOSE },
  { id: "tg26:r1-m3", closesAt: TG26_R1_CLOSE },
  { id: "tg26:r1-m4", closesAt: TG26_R1_CLOSE },
  TG26_FAVORITE,
  NBAEXP_LV_NAME,
  NBAEXP_LV_COLORS,
  NBAEXP_SEA_NAME,
  NBAEXP_SEA_COLORS,
  NBAEXP_SEA_LOGO,
];

export const pollFor = (id: unknown): Poll | null =>
  typeof id === "string" ? POLLS.find((p) => p.id === id) ?? null : null;

export const isClosed = (p: Poll, now = Date.now()) => now >= Date.parse(p.closesAt);

/** True for a pick-one-of-many poll (has `options`). */
export const isMulti = (p: Poll): p is Poll & { options: PollOption[] } => !!p.options?.length;

export const isOptionOf = (p: Poll, key: unknown): key is string =>
  typeof key === "string" && !!p.options?.some((o) => o.key === key);

export type VoteTally = { item: string; count: number; a: number; b: number; closed: boolean };

/** Tally for a pick-one-of-many poll: one count per option key (every key present). */
export type OptionTally = { item: string; count: number; counts: Record<string, number>; closed: boolean };

/** Whole-number percentages that always add to 100 (when there is a vote). */
export function percents(t: Pick<VoteTally, "a" | "b" | "count">): { a: number; b: number } {
  if (!t.count) return { a: 0, b: 0 };
  const a = Math.round((t.a / t.count) * 100);
  return { a, b: 100 - a };
}

/**
 * Whole-number percentages for many options that add to exactly 100 when
 * there is a vote (largest remainder; ties go to the earlier option).
 */
export function optionPercents(counts: Record<string, number>, keys: string[]): Record<string, number> {
  const total = keys.reduce((s, k) => s + (counts[k] ?? 0), 0);
  const out: Record<string, number> = {};
  if (!total) {
    for (const k of keys) out[k] = 0;
    return out;
  }
  const raw = keys.map((k, i) => ({ k, i, exact: ((counts[k] ?? 0) / total) * 100 }));
  for (const r of raw) out[r.k] = Math.floor(r.exact);
  let left = 100 - raw.reduce((s, r) => s + out[r.k], 0);
  const order = [...raw].sort((x, y) => y.exact - Math.floor(y.exact) - (x.exact - Math.floor(x.exact)) || x.i - y.i);
  for (const r of order) {
    if (left <= 0) break;
    out[r.k] += 1;
    left -= 1;
  }
  return out;
}
