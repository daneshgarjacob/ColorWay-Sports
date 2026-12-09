// Which court an NBA game is played on, for the court strip on NBA matchup
// cards (Jake 12/9: "like how we did it last year for the NBA playoffs", where
// every game card had the home floor under the two jerseys).
//
// Plain JS with no fs, so both the site (/tonight, via lib/nbaCourtImage.ts)
// and the tracker generator (scripts/nba-tracker-day.mjs) use the same rules.
//
// The rule is "never show a wrong floor": when we are not sure which court a
// game is on, nbaCourtFor returns null and the card looks exactly as before.
//   - NBA Cup group play nights: every game is a Cup game on the home team's
//     painted Cup court (content/data/nba-courts-2026-27.json).
//   - Cup quarterfinals and semifinals: null. Center court changes in the
//     knockout rounds (the NBA Cup logo replaces the team logo), so our renders,
//     which show the group play design, would be wrong.
//   - Cup Championship, Dec 11 at Hinkle Fieldhouse: the championship court.
//   - Classic Edition at home: that club's Classic floor where LockerVision
//     confirms it (Nets, Nuggets from Dec 27, Pacers, Spurs on sure nights); else null.
//   - City Edition / one-night specials (Vice City) at home: null (City floors
//     exist on the NBA's image server but are not yet tied to any game).
//   - Statement at home: Timberwolves get their Statement floor; Rockets null
//     (one of their Statement nights is on the Core floor, we cannot tell which).
//   - Otherwise the club's 2026-27 Core floor (all 30 clubs, NBA LockerVision).

const CUP = "/images/courts/nba/2026-27/cup";
const CORE = "/images/courts/nba/2026-27/core";
const CLASSIC = "/images/courts/nba/2026-27/classic";
const STATEMENT = "/images/courts/nba/2026-27/statement";

// Spurs Classic nights that could be the ABA Challenge Series floor instead
// (LockerVision's Classic-floor range runs Nov 4 to Apr 9, so those two are sure).
const SPURS_CLASSIC_UNSURE = ["2026-12-18", "2027-01-06", "2027-02-28", "2027-03-18"];

// NBA Cup 2026 group play nights (scripts/data/nba-cup-2026-27.json sources;
// every game on these dates was a Cup game, all home teams in Statement).
export const CUP_GROUP_DATES = ["2026-10-30", "2026-11-06", "2026-11-13", "2026-11-20", "2026-11-24", "2026-11-25", "2026-11-27"];
export const CUP_KNOCKOUT_DATES = ["2026-12-04", "2026-12-05", "2026-12-08"];
export const CUP_FINAL = {
  date: "2026-12-11",
  teams: ["BOS", "SAS"],
  src: "/images/posts/nba-cup-championship-court-2026/nba-cup-championship-court-hinkle-fieldhouse.jpg",
  label: "NBA Cup Championship court, Hinkle Fieldhouse",
};

/** fit: "cover" crops to the 2:1 strip (pos = object-position); "contain" letterboxes portrait posters. */
const C = (src, pos = "50% 50%", fit = "cover") => ({ src, pos, fit });

// tricode -> nickname, court file name (the same slug in every 2026-27 folder),
// and the floors. Every club's regular floor is its 2026-27 Core court from the
// NBA's LockerVision (public/images/courts/nba/2026-27/core/, collected 12/9).
// Alternate floors are used only where LockerVision's game list matches the
// home club's jersey schedule exactly (scripts/data/nba-announced-uniforms):
//   Nets Classic 9 of 9, Nuggets Classic 7 of 7 (from Dec 27), Pacers Classic
//   7 of 7, Timberwolves Statement 15 of 15 (outside Cup nights).
//   Spurs: 6 Classic home games but 5 on the Classic floor; the sixth is the
//   one-night ABA Challenge Series floor (no image, date not given), so the
//   possible dates are left out (null). Rockets: 10 Statement home games
//   outside Cup nights but 9 on the Statement floor, so all stay null.
export const NBA_COURTS = {
  ATL: { nick: "Hawks", cup: "hawks", regular: C(`${CORE}/hawks.jpg`) },
  BOS: { nick: "Celtics", cup: "celtics", regular: C(`${CORE}/celtics.jpg`) },
  BKN: { nick: "Nets", cup: "nets", regular: C(`${CORE}/nets.jpg`), classic: C(`${CLASSIC}/nets.jpg`) },
  CHA: { nick: "Hornets", cup: "hornets", regular: C(`${CORE}/hornets.jpg`) },
  CHI: { nick: "Bulls", cup: "bulls", regular: C(`${CORE}/bulls.jpg`) },
  CLE: { nick: "Cavaliers", cup: "cavaliers", regular: C(`${CORE}/cavaliers.jpg`) },
  DAL: { nick: "Mavericks", cup: "mavericks", regular: C(`${CORE}/mavericks.jpg`) },
  DEN: { nick: "Nuggets", cup: "nuggets", regular: C(`${CORE}/nuggets.jpg`), classic: { ...C(`${CLASSIC}/nuggets.jpg`), from: "2026-12-27" } },
  DET: { nick: "Pistons", cup: "pistons", regular: C(`${CORE}/pistons.jpg`) },
  GSW: { nick: "Warriors", cup: "warriors", regular: C(`${CORE}/warriors.jpg`) },
  HOU: { nick: "Rockets", cup: "rockets", regular: C(`${CORE}/rockets.jpg`), statementUnknown: true },
  IND: { nick: "Pacers", cup: "pacers", regular: C(`${CORE}/pacers.jpg`), classic: C(`${CLASSIC}/pacers.jpg`) },
  LAC: { nick: "Clippers", cup: "clippers", regular: C(`${CORE}/clippers.jpg`) },
  LAL: { nick: "Lakers", cup: "lakers", regular: C(`${CORE}/lakers.jpg`) },
  MEM: { nick: "Grizzlies", cup: "grizzlies", regular: C(`${CORE}/grizzlies.jpg`) },
  MIA: { nick: "Heat", cup: "heat", regular: C(`${CORE}/heat.jpg`) },
  MIL: { nick: "Bucks", cup: "bucks", regular: C(`${CORE}/bucks.jpg`) },
  MIN: { nick: "Timberwolves", cup: "timberwolves", regular: C(`${CORE}/timberwolves.jpg`), statement: C(`${STATEMENT}/timberwolves.jpg`) },
  NOP: { nick: "Pelicans", cup: "pelicans", regular: C(`${CORE}/pelicans.jpg`) },
  NYK: { nick: "Knicks", cup: "knicks", regular: C(`${CORE}/knicks.jpg`) },
  OKC: { nick: "Thunder", cup: "thunder", regular: C(`${CORE}/thunder.jpg`) },
  ORL: { nick: "Magic", cup: "magic", regular: C(`${CORE}/magic.jpg`) },
  PHI: { nick: "76ers", cup: "76ers", regular: C(`${CORE}/76ers.jpg`) },
  PHX: { nick: "Suns", cup: "suns", regular: C(`${CORE}/suns.jpg`) },
  POR: { nick: "Trail Blazers", cup: "trail-blazers", regular: C(`${CORE}/trail-blazers.jpg`) },
  SAC: { nick: "Kings", cup: "kings", regular: C(`${CORE}/kings.jpg`) },
  SAS: { nick: "Spurs", cup: "spurs", regular: C(`${CORE}/spurs.jpg`), classic: { ...C(`${CLASSIC}/spurs.jpg`), from: "2026-11-04", unsure: SPURS_CLASSIC_UNSURE } },
  TOR: { nick: "Raptors", cup: "raptors", regular: C(`${CORE}/raptors.jpg`) },
  UTA: { nick: "Jazz", cup: "jazz", regular: C(`${CORE}/jazz.jpg`) },
  WAS: { nick: "Wizards", cup: "wizards", regular: C(`${CORE}/wizards.jpg`) },
};

/** "boston-celtics" (team page slug) -> "BOS". */
export const NBA_SLUG_TRI = {
  "atlanta-hawks": "ATL", "boston-celtics": "BOS", "brooklyn-nets": "BKN", "charlotte-hornets": "CHA",
  "chicago-bulls": "CHI", "cleveland-cavaliers": "CLE", "dallas-mavericks": "DAL", "denver-nuggets": "DEN",
  "detroit-pistons": "DET", "golden-state-warriors": "GSW", "houston-rockets": "HOU", "indiana-pacers": "IND",
  "la-clippers": "LAC", "los-angeles-lakers": "LAL", "memphis-grizzlies": "MEM", "miami-heat": "MIA",
  "milwaukee-bucks": "MIL", "minnesota-timberwolves": "MIN", "new-orleans-pelicans": "NOP", "new-york-knicks": "NYK",
  "oklahoma-city-thunder": "OKC", "orlando-magic": "ORL", "philadelphia-76ers": "PHI", "phoenix-suns": "PHX",
  "portland-trail-blazers": "POR", "sacramento-kings": "SAC", "san-antonio-spurs": "SAS", "toronto-raptors": "TOR",
  "utah-jazz": "UTA", "washington-wizards": "WAS",
};

/**
 * The court for one game, or null when we cannot be sure which floor it is on.
 * @param {string} homeTri home club tricode ("BOS")
 * @param {string} date "YYYY-MM-DD" (US date of the game)
 * @param {string | undefined} homeCall the home club's jersey call ("Statement Edition", "Classic Edition", ...)
 * @returns {{ src: string, pos: string, fit: string, label: string } | null}
 */
export function nbaCourtFor(homeTri, date, homeCall) {
  const t = NBA_COURTS[homeTri];
  if (date === CUP_FINAL.date) {
    return CUP_FINAL.teams.includes(homeTri) ? { ...C(CUP_FINAL.src), label: CUP_FINAL.label } : null;
  }
  if (!t) return null;
  if (CUP_GROUP_DATES.includes(date)) return { ...C(`${CUP}/${t.cup}.jpg`), label: `${t.nick} NBA Cup court` };
  if (CUP_KNOCKOUT_DATES.includes(date)) return null;
  const call = homeCall ?? "";
  if (/Classic/i.test(call)) {
    const c = t.classic;
    return c && (!c.from || date >= c.from) && !c.unsure?.includes(date) ? { src: c.src, pos: c.pos, fit: c.fit, label: `${t.nick} Classic court` } : null;
  }
  if (/City/i.test(call)) return null;
  if (/Statement/i.test(call)) {
    if (t.statement) return { ...t.statement, label: `${t.nick} Statement court` };
    if (t.statementUnknown) return null;
  }
  return t.regular ? { ...t.regular, label: `${t.nick} home court` } : null;
}

/** Every court image the cards can show (scripts/image-variants.mjs makes small copies). */
export function allNbaCourtImages() {
  const out = new Set([CUP_FINAL.src]);
  for (const t of Object.values(NBA_COURTS)) {
    out.add(`${CUP}/${t.cup}.jpg`);
    for (const k of ["regular", "classic", "statement"]) if (t[k]) out.add(t[k].src);
  }
  return [...out];
}
