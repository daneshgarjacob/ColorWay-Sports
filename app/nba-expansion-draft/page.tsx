import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ExpansionDraftSimulator from "@/components/ExpansionDraftSimulator";
import { expansionTeams, ROSTERS_FETCHED } from "@/lib/expansionDraftData";
import { FIFTEENTH_PICK_MIN, W_AST, W_REB, GAMES_FULL } from "@/lib/expansionDraft";

// Fully static: no searchParams, no request data. The game runs in the browser
// and keeps its progress in localStorage.

const TITLE = "NBA Expansion Draft Simulator: Protect 8 Players, Then See Who Las Vegas And Seattle Take";
const DESCRIPTION =
  "Pick your NBA team, protect eight players, and run a mock expansion draft for Las Vegas and Seattle. Uses the 2004 Charlotte expansion rules as a stand-in, since the NBA has not set rules for a new draft.";
const PATH = "/nba-expansion-draft";
const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "ColorWay Sports" };

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  // Setting openGraph here replaces the root layout's, which drops the site's
  // default share image (app/opengraph-image.tsx), so name it again.
  openGraph: { title: "NBA Expansion Draft Simulator", description: DESCRIPTION, url: PATH, type: "website", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title: "NBA Expansion Draft Simulator", description: DESCRIPTION, images: [SHARE_IMAGE] },
};

const RULES_URL = "https://www.nba.com/hornets/news/draft_central_expansion_rules_summary.html";

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

const FAQ = [
  {
    q: "Is the NBA really adding Las Vegas and Seattle?",
    a: "As of December 2026 the NBA is reported to be close to adding teams in Las Vegas and Seattle for the 2029-30 season, but nothing is confirmed. The teams have no names yet, which is why this simulator just calls them Las Vegas and Seattle.",
  },
  {
    q: "What are the rules for the next NBA expansion draft?",
    a: "There are none yet. The NBA has not announced rules for a new expansion draft. This simulator uses the rules from the last one, the 2004 draft that stocked the Charlotte Bobcats, as a stand-in: each team could protect up to eight players, the new team could take no more than one player from any one team, and it had to take at least 14.",
  },
  {
    q: "How many players can each NBA team protect in an expansion draft?",
    a: "In 2004 each existing team could protect up to eight players. We use that number here. The league could pick a different number for Las Vegas and Seattle.",
  },
  {
    q: "Can both new teams take a player from the same team?",
    a: "Not in this simulator. The 2004 rule was one player per existing team, and with two new teams drafting we apply it across both of them, so each existing team loses at most one player in total. That is our assumption for a two-team draft, not an NBA rule.",
  },
  {
    q: "How does the computer decide who to protect and who to draft?",
    a: `It uses a simple value score built from each player's own numbers: points plus ${W_REB} times rebounds plus ${W_AST} times assists per game over this season and last, adjusted for games played and age. It is a formula to drive the game, not ColorWay Sports' ranking of players.`,
  },
  {
    q: "Will these rosters still be right in 2029?",
    a: "No. The rosters are today's, pulled from ESPN, and they will change many times before an expansion draft happens. Treat this as a way to argue about your team's core right now.",
  },
];

export default function NbaExpansionDraftPage() {
  const teams = expansionTeams();
  const fetched = fmtDate(ROSTERS_FETCHED);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Header />
      <main className="max-w-[820px] mx-auto px-4 sm:px-5 py-10 sm:py-14">
        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#0025CC] mb-3">NBA Expansion · Interactive Simulator</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#003087] tracking-tight mb-4 leading-tight">
          NBA Expansion Draft Simulator: Protect 8 Players, Then See Who Las Vegas And Seattle Take
        </h1>
        <p className="text-gray-700 leading-relaxed mb-3">
          If the NBA adds Las Vegas and Seattle, every team will have to decide which players to lock up before the new clubs
          raid its roster. Which eight would you keep on your team? Pick a team, protect eight players, and watch two new
          teams pick from everyone the league left exposed.
        </p>
        <div className="rounded-2xl bg-[#fff8e6] border border-[#f2dca4] px-4 py-3 mb-8 text-[14px] leading-relaxed text-[#3d2f00]">
          <strong>Read this first.</strong> Nothing here is official. The NBA has not confirmed expansion, the teams have no
          names, and <strong>no expansion draft rules have been set</strong>. We use the rules from the last NBA expansion
          draft (Charlotte, 2004) as a stand-in. Rosters are today&apos;s, from ESPN as of {fetched}, and they will change
          before 2029.
        </div>

        <ExpansionDraftSimulator teams={teams} />

        <div className="mt-14 space-y-10">
          <section>
            <h2 className="text-2xl font-extrabold text-[#003087] tracking-tight mb-3">How it works / The real rules</h2>
            <p className="text-gray-700 leading-relaxed mb-3">
              The last time the NBA held an expansion draft was 2004, to stock the Charlotte Bobcats. According to{" "}
              <a href={RULES_URL} className="text-[#0025CC] font-semibold underline" target="_blank" rel="noopener noreferrer">
                the NBA&apos;s own summary of the 2004 expansion rules
              </a>
              , each existing team could protect up to eight players, Charlotte could take no more than one player from any one
              team, and it had to take at least 14 players.
            </p>
            <p className="text-gray-700 leading-relaxed mb-3">This simulator uses those rules, with three choices of our own for a two-team draft:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-gray-700 leading-relaxed mb-3">
              <li>Las Vegas and Seattle alternate picks. A coin flip decides who goes first, and you can reroll it.</li>
              <li>The one-player limit covers both new teams together, so no existing team loses more than one player in total.</li>
              <li>
                Each new team takes 14 or 15 players. The 30 existing teams can give up at most 30 players, so two new teams
                cannot both go far past 14.
              </li>
            </ul>
            <p className="text-gray-700 leading-relaxed">
              The 2004 rules also covered things this game leaves out, such as which players had to be left unprotected and
              how contracts counted. Any real Las Vegas and Seattle draft could use different rules altogether.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-extrabold text-[#003087] tracking-tight mb-3">How the simulator picks</h2>
            <p className="text-gray-700 leading-relaxed mb-3">
              The computer needs a way to decide whom the other 29 teams protect and whom Las Vegas and Seattle take. It uses
              one number per player, worked out from that player&apos;s own stats on ESPN. Nobody at ColorWay Sports ranked
              anyone by hand, and the number is not our view of who is better. It only drives the computer&apos;s choices.
            </p>
            <ol className="list-decimal pl-5 space-y-1.5 text-gray-700 leading-relaxed mb-3">
              <li>
                <strong>Production:</strong> points + {W_REB} × rebounds + {W_AST} × assists per game, averaged over this season
                (2026-27) and last season together, weighted by games played in each.
              </li>
              <li>
                <strong>Games played:</strong> production is multiplied by 0.6 + 0.4 × (games over the two seasons ÷{" "}
                {GAMES_FULL}, never more than 1). A player who has barely played keeps 60 percent.
              </li>
              <li>
                <strong>Age:</strong> the new teams would not play until 2029-30, so younger players get a small bump: 23 or
                younger × 1.08, 24 to 27 × 1.04, 28 to 31 × 1.00, 32 to 34 × 0.92, 35 or older × 0.85.
              </li>
            </ol>
            <p className="text-gray-700 leading-relaxed mb-3">
              Every other team protects its top eight by that number. On each pick, Las Vegas or Seattle takes the highest
              number still exposed from a team that has not lost anyone yet. After 14 picks, a computer team takes a 15th
              player only if the best one left scores at least {FIFTEENTH_PICK_MIN}; otherwise it stops at 14, which is how some
              teams get through without losing anyone.
            </p>
            <p className="text-gray-700 leading-relaxed">
              The formula ignores defense, shooting, contracts and injuries beyond games missed. That is on purpose: it keeps
              the math simple enough to check by hand. Turn on Be the GM if you think it is picking the wrong players.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-extrabold text-[#003087] tracking-tight mb-3">More on NBA expansion</h2>
            <ul className="space-y-2">
              <li>
                <Link href="/nba-expansion-vote" className="text-[#0025CC] font-semibold">Vote: should the NBA expand to Las Vegas and Seattle?</Link>
              </li>
              <li>
                <Link href="/stories/nba-expansion-las-vegas-seattle-what-we-know" className="text-[#0025CC] font-semibold">
                  NBA expansion to Las Vegas and Seattle: what we know
                </Link>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-extrabold text-[#003087] tracking-tight mb-4">Frequently asked questions</h2>
            <div className="space-y-5">
              {FAQ.map((f) => (
                <div key={f.q}>
                  <h3 className="font-bold text-gray-900 mb-1 text-[16px]">{f.q}</h3>
                  <p className="text-gray-700 leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
          </section>

          <p className="text-gray-400 text-xs leading-relaxed border-t border-gray-100 pt-6">
            Rosters and stats from ESPN, fetched {fetched}, including two-way players as ESPN lists them. Team logos are the
            property of their teams. Las Vegas and Seattle are shown by city only: they have no team names, logos or colors.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
