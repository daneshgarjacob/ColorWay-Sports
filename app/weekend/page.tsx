import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MvSlot, { slotAfterCard } from "@/components/MvSlot";
import Link from "next/link";
import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/articleMeta";
import type { ReactNode } from "react";
import Breadcrumbs from "@/components/browse/Breadcrumbs";
import HubGameCard, { HubGameRow } from "@/components/hub/HubGameCard";
import FindYourTeam from "@/components/hub/FindYourTeam";
import { DayLabel, JerseyTile, Legend, SectionHead, SectionNote } from "@/components/hub/HubParts";
import { buildWeekendHub, dayHeading, weekendTeams, type HubGame } from "@/lib/weekendHub";
import { LEAGUE_LOGO } from "@/lib/tonight";

// Weekend Uniform Hub (Jake approved the mockup 12/2): every game from Friday
// to Monday across the NFL, college football, the NBA and the NHL, with both
// teams' uniforms. All of it comes from data the site already keeps (see
// lib/weekendHub.ts); the weekend is worked out from the render date, so the
// page moves to the next weekend on its own every Tuesday.
//
// Re-rendered every 6 hours (and on every deploy). Nothing on this page reads
// public/, so a re-render on Vercel shows the same tiles as the build.
export const revalidate = 21600;

export async function generateMetadata(): Promise<Metadata> {
  const hub = buildWeekendHub(new Date());
  const title = `Weekend Uniforms: What Every Team Is Wearing, ${hub.rangeLabel}, ${hub.year}`;
  const description = `Every NFL, college football, NBA and NHL uniform for the weekend of ${hub.rangeLabel.replace(" To ", "-")}: both teams' jerseys for each game, confirmed or projected, with the special looks marked.`;
  return {
    title,
    description,
    alternates: { canonical: "/weekend" },
    openGraph: { title, description, url: "/weekend", type: "website", images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
  };
}

function Grid({ games }: { games: HubGame[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {games.map((g, i) => [<HubGameCard key={g.id} g={g} />, slotAfterCard(i, games.length)])}
    </div>
  );
}

/** Cards grouped under day headings, in date order. */
function ByDay({ games }: { games: HubGame[] }) {
  const days = [...new Set(games.map((g) => g.date))];
  return (
    <>
      {days.map((d) => (
        <div key={d}>
          <DayLabel>{dayHeading(d)}</DayLabel>
          <Grid games={games.filter((g) => g.date === d)} />
        </div>
      ))}
    </>
  );
}

function Rows({ games }: { games: HubGame[] }) {
  if (!games.length) return null;
  const days = [...new Set(games.map((g) => g.date))];
  return (
    <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
      {days.map((d) => (
        <div key={d} className="rounded-2xl bg-white border border-black/[0.07] overflow-hidden self-start">
          <div className="px-4 py-2.5 bg-[#F4F5F7] text-[12px] font-extrabold uppercase tracking-[0.12em] text-steel">{dayHeading(d)}</div>
          {games.filter((g) => g.date === d).map((g) => (
            <HubGameRow key={g.id} g={g} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Featured({ g }: { g: HubGame }) {
  const title = g.title ?? `${g.away.name} At ${g.home.name}`;
  const meta = [dayHeading(g.date).replace(/^(\w{3})\w*,\s(\w{3})\w*/, "$1, $2"), g.time, g.tv].filter(Boolean).join(" · ");
  return (
    <a href={`#${g.id}`} className="snap-start flex-shrink-0 w-[84%] sm:w-[46%] lg:w-auto rounded-[18px] bg-white border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col hover:shadow-[0_10px_28px_rgba(0,0,0,0.09)] transition-shadow">
      <div className="relative bg-gradient-to-b from-[#f4f6fa] to-white px-3.5 pt-11 pb-3 flex items-end justify-center gap-2.5">
        <span className="absolute top-2.5 left-3 flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.12em] text-[#0b0b0f]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LEAGUE_LOGO[g.league]} alt="" className="w-[18px] h-[18px] object-contain" />
          {g.league === "CFB" ? "COLLEGE" : g.league}
        </span>
        {g.grade && (
          <span className="absolute top-2 right-2.5 font-display font-black text-[15px] text-white bg-[#0b0b0f] rounded-lg px-2 py-0.5">
            <small className="font-sans text-[9px] tracking-[0.1em] opacity-70 mr-1">GRADE</small>
            {g.grade}
          </span>
        )}
        <JerseyTile img={g.away.img} logo={g.away.logo} mono={g.away.mono} cover={g.away.cover} alt={`${g.away.name} ${g.away.look ?? ""}`} size={112} />
        <span className="font-display font-black text-[13px] text-steel self-center">{g.joiner}</span>
        <JerseyTile img={g.home.img} logo={g.home.logo} mono={g.home.mono} cover={g.home.cover} alt={`${g.home.name} ${g.home.look ?? ""}`} size={112} />
      </div>
      <div className="px-4 pt-3 pb-4 flex flex-col flex-1">
        <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#0025CC]">{meta}</span>
        <h3 className="font-display font-black text-[19px] leading-[1.25] text-[#0b0b0f] mt-1.5 mb-1.5">{title}</h3>
        {g.why && <p className="text-[15px] leading-normal text-[#5b6474] flex-1">{g.why}</p>}
        <span className="mt-3 text-[14px] font-bold text-[#0025CC]">See both uniforms &rarr;</span>
      </div>
    </a>
  );
}

const LEAGUES = [
  { key: "NFL", label: "NFL" },
  { key: "CFB", label: "College" },
  { key: "NBA", label: "NBA" },
  { key: "NHL", label: "NHL" },
];

export default function WeekendPage() {
  const now = new Date();
  const hub = buildWeekendHub(now);
  const { nfl, cfb, nba, nhl } = hub;
  const nflSpecial = nfl.games.filter((g) => g.special).length;
  const updated = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });

  // Lead from the data: what is on, by league, in plain words.
  const bits = [
    nfl.games.length ? `${nfl.games.length} NFL game${nfl.games.length === 1 ? "" : "s"}${nflSpecial ? ` with ${nflSpecial} special look${nflSpecial === 1 ? "" : "s"}` : ""}` : "",
    cfb.games.length ? `${cfb.games.length} college football game${cfb.games.length === 1 ? "" : "s"}` : "",
    nba.special.length + nba.rest.length ? `${nba.special.length + nba.rest.length} NBA games` : "",
    nhl.special.length ? `${nhl.special.length} NHL special-sweater night${nhl.special.length === 1 ? "" : "s"}` : nhl.rest.length ? `${nhl.rest.length} NHL games` : "",
  ].filter(Boolean);
  const lead = bits.length > 1 ? `${bits.slice(0, -1).join(", ")} and ${bits.at(-1)}` : bits[0] ?? "";
  const top = hub.featured[0];

  const sections: { key: string; node: ReactNode }[] = [];

  if (nfl.games.length) {
    sections.push({
      key: "nfl",
      node: (
        <section>
          <SectionHead id="nfl" title={`NFL Week ${nfl.week}`} logo={LEAGUE_LOGO.NFL} more={nfl.guide ? { href: `/stories/${nfl.guide.slug}`, label: "Full Guide" } : { href: "/stories/nfl-uniform-tracker-2026", label: "NFL Tracker" }} />
          <SectionNote>
            {nflSpecial ? `${nflSpecial} special look${nflSpecial === 1 ? "" : "s"} this weekend, marked in blue. ` : ""}
            {nfl.earlier ? (
              <>
                {nfl.earlier === 1 ? "The week's earlier game is" : `The week's ${nfl.earlier} earlier games are`} in the{" "}
                {nfl.guide ? <Link prefetch={false} href={`/stories/${nfl.guide.slug}`}>Week {nfl.week} guide</Link> : `Week ${nfl.week} guide`}.{" "}
              </>
            ) : null}
            {nfl.byes.length ? `Byes: ${nfl.byes.join(", ")}.` : ""}
          </SectionNote>
          <ByDay games={nfl.games} />
        </section>
      ),
    });
  }

  if (cfb.games.length) {
    const guide = cfb.guides[0];
    const hasBowls = cfb.games.some((g) => g.id.startsWith("bowl-"));
    sections.push({
      key: "cfb",
      node: (
        <section>
          <SectionHead
            id="cfb"
            title={hasBowls ? "College Football: Bowls And Playoff" : cfb.guides.length ? "College Football: Championship Week" : "College Football"}
            logo={LEAGUE_LOGO.CFB}
            more={hasBowls ? { href: "/bowl-games", label: "Every Bowl" } : guide ? { href: `/stories/${guide.slug}`, label: "Full Guide" } : undefined}
          />
          <SectionNote>
            At a neutral site the designated home team, listed second, gets first choice of color. Each look stays Expected until the school posts it.
          </SectionNote>
          <ByDay games={cfb.games} />
        </section>
      ),
    });
  }

  if (nba.special.length || nba.rest.length) {
    sections.push({
      key: "nba",
      node: (
        <section>
          <SectionHead id="nba" title={nba.special.some((g) => g.tag === "NBA Cup") ? "NBA: Cup Games And Special Jerseys" : "NBA"} logo={LEAGUE_LOGO.NBA} more={{ href: "/stories/nba-uniform-tracker-2026-27", label: "NBA Tracker" }} />
          <SectionNote>
            Every jersey below is from the NBA&apos;s own game-by-game uniform schedule.
            {nba.special.length ? " Cup games and City, Classic and Specter nights get a card; the rest are listed after them." : ""}
          </SectionNote>
          {nba.special.length > 0 && <ByDay games={nba.special} />}
          {nba.rest.length > 0 && (
            <>
              <DayLabel>Every Other NBA Game</DayLabel>
              <Rows games={nba.rest} />
            </>
          )}
        </section>
      ),
    });
  }

  if (nhl.special.length || nhl.rest.length) {
    sections.push({
      key: "nhl",
      node: (
        <section>
          <SectionHead id="nhl" title={nhl.special.length ? "NHL: Special Sweater Nights" : "NHL"} logo={LEAGUE_LOGO.NHL} more={{ href: "/stories/nhl-uniform-tracker-2026-27", label: "NHL Tracker" }} />
          <SectionNote>
            {nhl.special.length ? "Special sweaters come from each team's own schedule. " : ""}
            Every other game: the home team in its dark sweater and the road team in white, until we see otherwise.
          </SectionNote>
          {nhl.special.length > 0 && <ByDay games={nhl.special} />}
          {nhl.rest.length > 0 && (
            <>
              <DayLabel>Every Other NHL Game</DayLabel>
              <Rows games={nhl.rest} />
            </>
          )}
        </section>
      ),
    });
  }

  return (
    <>
      <Header />
      <main className="max-w-[1140px] mx-auto px-4 lg:px-8 pb-10">
        <div className="pt-5 flex items-center justify-between gap-3 text-[13px]">
          <Breadcrumbs crumbs={[{ label: "Home", href: "/" }, { label: "Today's Uniforms", href: "/tonight" }, { label: "This Weekend" }]} />
          <b className="text-[11px] tracking-[0.14em] text-[#0b0b0f] whitespace-nowrap">EVERY LEAGUE</b>
        </div>

        <section className="pt-4 pb-7 border-b border-border">
          <span className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#0025CC]">Weekend Uniforms · {hub.rangeLabel}</span>
          <h1 className="font-display font-black text-[34px] lg:text-[46px] leading-[1.08] tracking-[-0.02em] text-[#0b0b0f] mt-2.5 mb-3.5 max-w-[880px]">
            Weekend Uniforms: What Every Team Is Wearing, {hub.rangeLabel}, {hub.year}
          </h1>
          <p className="text-[18px] leading-relaxed text-[#2a2a2a] max-w-[760px]">
            {lead ? `Friday to Monday on one page: ${lead}.` : "Friday to Monday on one page."}
            {top?.title ? ` The best-looking game on our board: ${top.title.replace(/:.*$/, "")}.` : ""} Find your team, see both jerseys, then tap through for the full story.
          </p>
          <div className="mt-3.5 text-[13px] text-steel">
            By <b className="text-[#0b0b0f] font-semibold">ColorWay Sports Staff</b> · Updated {updated}
          </div>
          <Legend items={["Confirmed", "Scheduled", "Reported", "Expected", "Worn"]} />
        </section>

        <FindYourTeam teams={weekendTeams(hub)} leagues={LEAGUES} placeholder="Find a team, like Steelers" />

        {hub.featured.length > 0 && (
          <section className="pt-9">
            <div className="flex items-center justify-between gap-3 border-b-2 border-[#0b0b0f] pb-2.5">
              <h2 className="font-display font-black text-[24px] sm:text-[26px] text-[#0b0b0f]">Best-Looking Games</h2>
              <span className="text-[12px] font-semibold text-steel lg:hidden">Swipe &rarr;</span>
            </div>
            <SectionNote>The highest matchup grades on this weekend&apos;s slate, from our own previews.</SectionNote>
            <div className="mt-3 flex gap-3 -mx-4 px-4 pb-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-mandatory lg:grid lg:grid-cols-4 lg:mx-0 lg:px-0 lg:overflow-visible">
              {hub.featured.map((g) => (
                <Featured key={g.id} g={g} />
              ))}
            </div>
          </section>
        )}

        {sections.map((s) => (
          <div key={s.key}>
            {/* Mediavine in-feed spot between league sections, as on /tonight. */}
            <MvSlot className="my-8" />
            {s.node}
          </div>
        ))}

        {!sections.length && (
          <p className="font-display font-black text-[20px] mt-10">No games on the board for this weekend yet.</p>
        )}

        <section className="mt-12 rounded-[18px] bg-[#0b0b0f] text-white px-5 py-5 sm:px-6">
          <h2 className="font-display font-black text-[20px]">Every Day, Not Just The Weekend</h2>
          <p className="text-[15.5px] text-white/75 mt-1.5 leading-relaxed">
            Today&apos;s games and both jerseys are on{" "}
            <Link prefetch={false} href="/tonight" className="text-[#9db0ff] font-bold">Today&apos;s Uniforms</Link>, and every bowl and playoff game is on{" "}
            <Link prefetch={false} href="/bowl-games" className="text-[#9db0ff] font-bold">the bowl season hub</Link>.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
