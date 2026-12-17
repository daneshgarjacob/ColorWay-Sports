import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MvSlot from "@/components/MvSlot";
import { CreditText, PollBallot } from "@/components/FavoriteVote";
import { NBAEXP_LV_COLORS, NBAEXP_LV_NAME, NBAEXP_SEA_COLORS, NBAEXP_SEA_LOGO, NBAEXP_SEA_NAME, SONICS_LOGO_PICS } from "@/lib/votes/polls";
import IdeaForm from "./IdeaForm";
import SharePicks from "./SharePicks";

// Fan vote on names, colors and logos for the reported NBA expansion teams in
// Las Vegas and Seattle. Fully static: no searchParams, no request data. The
// ballots server-render idle and only call /api/votes after a tap, or on load
// when this browser already voted (components/FavoriteVote.tsx).

const SITE = "https://www.colorwaysports.com";
const CANONICAL = `${SITE}/nba-expansion-vote`;
const TITLE = "Name The NBA's New Teams: Vote On Las Vegas And Seattle";
const DESC =
  "Vote on names, colors and logos for the NBA's reported expansion teams in Las Vegas and Seattle. SuperSonics or Sonics? Jacks or Vipers? Pick yours and see how other fans voted.";

// Turn on when the expansion draft game at /nba-expansion-draft is live.
const SHOW_DRAFT_LINK = true;

const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "ColorWay Sports" };

export const metadata: Metadata = {
  title: `${TITLE} | ColorWay Sports`,
  description: DESC,
  alternates: { canonical: CANONICAL },
  // Setting openGraph here replaces the root layout's, which drops the site's
  // default share image (app/opengraph-image.tsx), so name it again.
  openGraph: { title: TITLE, description: DESC, url: CANONICAL, type: "website", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: [SHARE_IMAGE] },
};

export const dynamic = "force-static";

const FAQ = [
  {
    q: "Is the NBA adding teams in Las Vegas and Seattle?",
    a: "It was reported on December 16, 2026 that the NBA is expected to add teams in Las Vegas and Seattle, starting in the 2029-30 season. Nothing is confirmed yet: no team has been awarded, and no owner, name, colors or logo has been announced.",
  },
  {
    q: "Will Seattle get the SuperSonics name back?",
    a: "When the team moved to Oklahoma City in 2008, the settlement with Seattle left the SuperSonics name, logo and colors behind for a future Seattle NBA team, subject to league approval. Whether a new Seattle team uses them is up to the new owners and the league.",
  },
  {
    q: "What colors did the SuperSonics wear?",
    a: "Green and gold from 1967 until 1995. In July 1995 the team darkened its green and added red and bronze with the Space Needle logo. In 2001 it went back to green and gold, which it wore until the move in 2008.",
  },
  {
    q: "Why is Jacks on the Las Vegas list?",
    a: "A company tied to a group bidding for a Las Vegas team filed trademarks for LV Jacks and Las Vegas Jacks in 2025. A trademark filing is not a team name. The league has not awarded the team or approved any name.",
  },
  {
    q: "How does the vote work?",
    a: "Tap your pick in each poll, then tap Vote. You get one vote per poll on each device, and you see the results right after you vote. Voting is open until March 31, 2027.",
  },
  {
    q: "Can I send my own name or logo idea?",
    a: "Yes. Use the box at the bottom of this page to send a name, a color idea or a link to your own logo or jersey design. We read every one, and the best ideas may be featured with your first name only.",
  },
];

const SONICS_HISTORY = "/stories/seattle-supersonics-logo-and-uniform-history";

// One line per era, all from the Sonics logo history story (Seattle Times, July
// 6, 1995; Seattle Post-Intelligencer, July 6, 1995; 99% Invisible). No
// free-to-use picture of the 1975-1995 skyline logo was found, so it is words only.
const SONICS_ERAS: { years: string; line: string; pic: (typeof SONICS_LOGO_PICS)[keyof typeof SONICS_LOGO_PICS] | null }[] = [
  {
    years: "1967-1975",
    line: "Three logos in the first seven years. The Space Needle was part of the first one, in 1967.",
    pic: SONICS_LOGO_PICS["logo-1967"],
  },
  {
    years: "1975-1995",
    line: "The Seattle skyline against a basketball. It lasted 20 years, through the 1979 title.",
    pic: null,
  },
  {
    years: "1995-2001",
    line: "The Space Needle in the SONICS wordmark, with red and bronze added. Designed by Tom O'Grady.",
    pic: SONICS_LOGO_PICS["logo-1995"],
  },
  {
    years: "2001-2008",
    line: "Back to green and gold under owner Howard Schultz, until the move to Oklahoma City.",
    pic: SONICS_LOGO_PICS["logo-2001"],
  },
];

function SonicsLogoStrip() {
  return (
    <section aria-labelledby="sonics-logos-h" className="mt-8">
      <h3 id="sonics-logos-h" className="m-0 font-display text-[22px] font-black leading-tight tracking-[-0.01em] text-blue-dark">
        Every SuperSonics Logo, 1967 To 2008
      </h3>
      <ol className="m-0 mt-3 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-4">
        {SONICS_ERAS.map((e) => (
          <li key={e.years} className="m-0 flex flex-col rounded-[12px] border border-[#e3e7ec] bg-[#f7f8fa] p-2.5">
            <div className="flex h-[96px] items-center justify-center overflow-hidden rounded-[8px] bg-white p-1.5">
              {e.pic ? (
                // eslint-disable-next-line @next/next/no-img-element -- site serves public/ images raw
                <img
                  src={e.pic.img}
                  alt={e.pic.alt}
                  width={e.pic.width}
                  height={e.pic.height}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto max-h-full w-auto max-w-full object-contain"
                />
              ) : (
                <p className="m-0 px-1 text-center text-[13px] leading-snug text-[#6b7380]">No free-to-use image of this logo</p>
              )}
            </div>
            <p className="m-0 mt-2 font-display text-[16px] font-black tabular-nums text-blue-dark">{e.years}</p>
            <p className="m-0 mt-1 text-[14px] leading-snug text-[#444]">{e.line}</p>
            {e.pic && (
              <p className="m-0 mt-auto pt-1.5 text-[11px] leading-snug text-[#6b7380]">
                <CreditText credit={e.pic.credit} />
              </p>
            )}
          </li>
        ))}
      </ol>
      <p className="m-0 mt-3 text-[16px] leading-[1.5] text-[#444]">
        The full story, with photos of every uniform:{" "}
        <Link prefetch={false} href={SONICS_HISTORY} className={linkCls}>
          SuperSonics logo and uniform history
        </Link>
        .
      </p>
    </section>
  );
}

const linkCls = "font-bold text-orange underline underline-offset-2 hover:no-underline";

function Section({ id, kicker, title, children }: { id: string; kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20 pt-6">
      <p className="m-0 font-display text-[13px] font-extrabold uppercase tracking-[0.16em] text-orange">{kicker}</p>
      <h2 id={`${id}-h`} className="mt-2 mb-0 font-display text-[30px] font-black leading-[1.05] tracking-[-0.02em] text-blue-dark sm:text-[36px]">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function NbaExpansionVotePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Header />
      <main className="bg-white pb-20">
        <div className="mx-auto max-w-[760px] px-5">
          <header className="pt-10 pb-2">
            <p className="m-0 font-display text-[14px] font-extrabold uppercase tracking-[0.16em] text-orange">Fan Vote · NBA</p>
            <h1 className="mt-3 mb-0 font-display text-[34px] font-black leading-[1.04] tracking-[-0.03em] text-blue-dark sm:text-[46px]">{TITLE}</h1>
            <p className="mt-4 mb-0 text-[19px] leading-[1.6] text-[#333]">
              The NBA is expected to add teams in Las Vegas and Seattle, it was reported on December 16. Nothing is confirmed:
              no team has been awarded and there are no names, colors or logos yet. If it happens, both teams would start in
              the 2029-30 season. So you pick. Vote on the names and colors for each city, and which SuperSonics logo should come
              back.
            </p>
            <p className="mt-4 mb-0 text-[17px] leading-[1.6] text-[#444]">
              Catch up first:{" "}
              <Link prefetch={false} href="/stories/nba-expansion-las-vegas-seattle-what-we-know" className={linkCls}>
                what we know about NBA expansion
              </Link>{" "}
              and{" "}
              <Link prefetch={false} href={SONICS_HISTORY} className={linkCls}>
                every SuperSonics logo and uniform
              </Link>
              .
            </p>
            <nav aria-label="Jump to a city" className="mt-5 flex flex-wrap gap-2">
              <a href="#las-vegas" className="rounded-full border border-black/15 px-4 py-2 text-[15px] font-bold text-blue-dark no-underline hover:border-orange">
                Las Vegas
              </a>
              <a href="#seattle" className="rounded-full border border-black/15 px-4 py-2 text-[15px] font-bold text-blue-dark no-underline hover:border-orange">
                Seattle
              </a>
              <a href="#send-an-idea" className="rounded-full border border-black/15 px-4 py-2 text-[15px] font-bold text-blue-dark no-underline hover:border-orange">
                Send An Idea
              </a>
            </nav>
            {SHOW_DRAFT_LINK && (
              <Link
                prefetch={false}
                href="/nba-expansion-draft"
                className="mt-5 inline-flex min-h-[48px] items-center rounded-full bg-orange px-6 text-[17px] font-extrabold text-white no-underline hover:bg-[#001a99]"
              >
                Play The Expansion Draft: Protect 8 Players →
              </Link>
            )}
            <SharePicks placement="top" />
          </header>

          <Section id="las-vegas" kicker="Expansion Team · Las Vegas" title="Las Vegas">
            <p className="mt-3 mb-0 text-[17px] leading-[1.6] text-[#444]">
              A brand-new franchise, so everything is open: the name, the colors, the logo.
            </p>
            <PollBallot poll={NBAEXP_LV_NAME} />
            <p className="mt-8 mb-0 inline-block rounded-full bg-[#fff4d6] px-3 py-1 text-[13px] font-extrabold uppercase tracking-[0.1em] text-[#7a5600]">
              Fan ideas, nothing official
            </p>
            <PollBallot poll={NBAEXP_LV_COLORS} />
          </Section>

          <MvSlot className="my-10" />

          <Section id="seattle" kicker="Expansion Team · Seattle" title="Seattle">
            <p className="mt-3 mb-0 text-[17px] leading-[1.6] text-[#444]">
              The SuperSonics played in Seattle from 1967 to 2008 and won the 1979 NBA title before the team moved to Oklahoma
              City and became the Thunder. The name, logo and colors stayed behind for a future Seattle team.
            </p>
            <PollBallot poll={NBAEXP_SEA_NAME} />
            <PollBallot poll={NBAEXP_SEA_COLORS} />
            <SonicsLogoStrip />
            <PollBallot poll={NBAEXP_SEA_LOGO} />
          </Section>

          <SharePicks placement="bottom" />

          <section id="send-an-idea" aria-labelledby="send-an-idea-h" className="mt-10 scroll-mt-20 rounded-[16px] border border-[#e3e7ec] p-5 sm:p-7">
            <h2 id="send-an-idea-h" className="m-0 font-display text-[26px] font-black leading-tight tracking-[-0.02em] text-blue-dark">
              Have a better name, color idea or your own logo or jersey design? Send it to us
            </h2>
            <div className="mt-5">
              <IdeaForm />
            </div>
          </section>

          <MvSlot className="my-10" />

          <section aria-labelledby="faq-h">
            <h2 id="faq-h" className="m-0 mb-5 font-display text-[28px] font-black tracking-[-0.02em] text-blue-dark">
              Frequently Asked Questions
            </h2>
            {FAQ.map((f) => (
              <div key={f.q} className="mb-5">
                <h3 className="m-0 mb-1.5 text-[17px] font-extrabold text-[#1a1a1a]">{f.q}</h3>
                <p className="m-0 text-[16px] leading-[1.65] text-[#555]">{f.a}</p>
              </div>
            ))}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
