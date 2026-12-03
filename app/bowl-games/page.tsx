import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MvSlot from "@/components/MvSlot";
import Link from "next/link";
import type { Metadata } from "next";
import { Fragment } from "react";
import Breadcrumbs from "@/components/browse/Breadcrumbs";
import FindYourTeam, { type FindTeam } from "@/components/hub/FindYourTeam";
import { Legend, SectionHead, SectionNote } from "@/components/hub/HubParts";
import { BowlRow, BracketSlot } from "@/components/hub/BowlBits";
import { BOWL_SEASON, BOWL_TEAMS_SET, getBowlGames, longDate, type BowlGame } from "@/lib/bowlGames";
import { LEAGUE_LOGO } from "@/lib/tonight";

// Bowl And Playoff Uniform Hub (Jake approved the mockup 12/2). Every bowl and
// College Football Playoff game from content/data/bowl-games-2026-27.json, in
// date order, each linking to its own game page. Teams are empty until
// selection day; adding team ids to the data file fills this page, the game
// pages and the college section of /weekend at once.
export const dynamic = "force-static";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MON3 = MONTHS.map((m) => m.slice(0, 3).toUpperCase());
const DOW3 = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function seasonSpan(games: BowlGame[]): string {
  const dated = games.filter((g) => g.date).map((g) => g.date!).sort();
  const f = (iso: string) => {
    const [, m, d] = iso.split("-").map(Number);
    return `${MONTHS[m - 1]} ${d}`;
  };
  return `${f(dated[0])} To ${f(dated.at(-1)!)}`;
}

export function generateMetadata(): Metadata {
  const games = getBowlGames();
  const bowls = games.filter((g) => g.round === "bowl").length;
  const cfp = games.length - bowls;
  const title = `Bowl Season Uniforms ${BOWL_SEASON}: Every Bowl And College Football Playoff Game`;
  const description = `What every team wears in all ${bowls} bowl games and ${cfp} College Football Playoff games of ${BOWL_SEASON}: dates, sites, TV, the bracket, and both teams' uniforms for each game, projected or confirmed.`;
  return {
    title,
    description,
    alternates: { canonical: "/bowl-games" },
    openGraph: { title, description, url: "/bowl-games", type: "website" },
  };
}

export default function BowlGamesPage() {
  const games = getBowlGames();
  const bowls = games.filter((g) => g.round === "bowl").length;
  const cfp = games.filter((g) => g.isCfp);
  const setCount = games.filter((g) => g.indexable).length;
  const teamsSetLabel = longDate(BOWL_TEAMS_SET);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const beforeSelection = today <= BOWL_TEAMS_SET && setCount === 0;
  const span = seasonSpan(games);

  const rounds: { key: BowlGame["round"]; title: string }[] = [
    { key: "cfp-first-round", title: "First Round" },
    { key: "cfp-quarterfinal", title: "Quarterfinals" },
    { key: "cfp-semifinal", title: "Semifinals" },
    { key: "cfp-championship", title: "Championship" },
  ];
  const roundWhen = (key: BowlGame["round"]) => {
    const ds = [...new Set(cfp.filter((g) => g.round === key && g.date).map((g) => g.date!))].sort();
    const f = (iso: string) => `${MON3[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8))}`;
    return ds.map(f).join(", ");
  };

  // Date groups for the full list, undated games (Arizona Bowl) last.
  const groups: { date: string | null; games: BowlGame[] }[] = [];
  for (const g of games) {
    const last = groups.at(-1);
    if (last && last.date === g.date) last.games.push(g);
    else groups.push({ date: g.date, games: [g] });
  }

  const teams: FindTeam[] = [];
  for (const g of games) {
    for (const s of [g.awaySide, g.homeSide]) {
      if (s && !teams.some((t) => t.name === s.name)) teams.push({ league: g.isCfp ? "CFP" : "BOWL", name: s.name, logo: s.logo, mono: s.mono, anchor: g.slug });
    }
  }
  teams.sort((a, b) => a.name.localeCompare(b.name));

  const faq = [
    {
      q: `When are the ${BOWL_SEASON} bowl matchups announced?`,
      a: `The College Football Playoff field, seeds and most bowl pairings are announced on selection day, ${teamsSetLabel}. Every game on this page has its date, site and TV network now, and the teams fill in as they are named.`,
    },
    {
      q: "How do you project what each team will wear in a bowl game?",
      a: "At a neutral-site bowl, one team is the designated home team and gets first choice of jersey color; the other usually wears white. We start from that and from what each team wore this season, mark the look Expected, and switch it to Confirmed when the team posts its uniform.",
    },
    {
      q: `Which bowls are College Football Playoff games in ${BOWL_SEASON}?`,
      a: `The first round is played on campus at the higher seed. The quarterfinals are the ${cfp.filter((g) => g.round === "cfp-quarterfinal").map((g) => g.name).join(", ")}, the semifinals are the ${cfp.filter((g) => g.round === "cfp-semifinal").map((g) => g.name).join(" and ")}, and the national championship is at ${cfp.find((g) => g.round === "cfp-championship")?.stadium ?? "a neutral site"}.`,
    },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  let sinceSlot = 0;

  return (
    <>
      <Header />
      <main className="max-w-[1140px] mx-auto px-4 lg:px-8 pb-10">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="pt-5 flex items-center justify-between gap-3 text-[13px]">
          <Breadcrumbs crumbs={[{ label: "Home", href: "/" }, { label: "College Football", href: "/stories?league=college" }, { label: "Bowl Season" }]} />
          <b className="text-[11px] tracking-[0.14em] text-[#0b0b0f] whitespace-nowrap">COLLEGE</b>
        </div>

        <section className="pt-4 pb-7 border-b border-border">
          <span className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#0025CC]">Bowl Season · {span}</span>
          <h1 className="font-display font-black text-[34px] lg:text-[46px] leading-[1.08] tracking-[-0.02em] text-[#0b0b0f] mt-2.5 mb-3.5 max-w-[880px]">
            Bowl Season Uniforms {BOWL_SEASON}: Every Bowl And Playoff Game
          </h1>
          <p className="text-[18px] leading-relaxed text-[#2a2a2a] max-w-[760px]">
            All {bowls} bowl games and all {cfp.length} College Football Playoff games in date order, with both teams and the uniform each one wears. Every look is marked Expected or Confirmed, and changes the moment a team posts it.
          </p>
          <div className="mt-3.5 text-[13px] text-steel">
            By <b className="text-[#0b0b0f] font-semibold">ColorWay Sports Staff</b> · {setCount ? `${setCount} of ${games.length} matchups set` : "Dates, sites and TV from ESPN and the College Football Playoff"}
          </div>
          <Legend items={["Confirmed", "Expected", "Worn"]} />
          {beforeSelection && (
            <div className="mt-5 rounded-2xl bg-[#0b0b0f] text-white px-4 py-4 sm:px-5 flex gap-3.5 items-center">
              <span className="flex-shrink-0 w-[52px] rounded-[10px] overflow-hidden bg-white text-center" aria-hidden="true">
                <i className="block not-italic bg-[#0025CC] text-white text-[10px] font-extrabold tracking-[0.12em] py-[3px]">{MON3[Number(BOWL_TEAMS_SET.slice(5, 7)) - 1]}</i>
                <b className="block text-[#0b0b0f] font-display text-[22px] font-black py-1">{Number(BOWL_TEAMS_SET.slice(8))}</b>
              </span>
              <div>
                <strong className="font-display text-[17px] block leading-tight">Matchups Are Set {teamsSetLabel}</strong>
                <span className="text-[14.5px] text-white/75 block mt-1 leading-snug">
                  The playoff field and most bowl pairings come out on selection day. Until then each slot reads TBD, and we add the teams and their expected looks that night.
                </span>
              </div>
            </div>
          )}
        </section>

        <FindYourTeam teams={teams} leagues={[{ key: "CFP", label: "Playoff" }, { key: "BOWL", label: "Bowls" }]} placeholder="Find your team" emptyText="No team by that name is in a bowl yet." />

        <nav className="mt-6 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Jump to">
          {[
            { href: "#playoff", label: "Playoff", n: cfp.length },
            { href: "#by-date", label: "Every Game By Date", n: games.length },
            { href: "#how", label: "How We Project Uniforms" },
          ].map((c) => (
            <a key={c.href} href={c.href} className="rounded-full border border-border bg-white px-3.5 py-2 font-display font-extrabold text-[14px] text-[#0b0b0f] whitespace-nowrap hover:border-[#0b0b0f]">
              {c.label}
              {c.n ? <small className="font-sans font-semibold text-[12px] text-steel ml-1.5">{c.n}</small> : null}
            </a>
          ))}
        </nav>

        <section className="pt-9">
          <SectionHead id="playoff" title="College Football Playoff" logo={LEAGUE_LOGO.CFB} />
          <SectionNote>Twelve teams, four rounds. The first round is on campus at the higher seed, then the bowls take over.</SectionNote>
          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.05fr_1.05fr_1fr_1fr] gap-4 lg:gap-3.5 items-start">
            {rounds.map((r) => (
              <div key={r.key}>
                <h3 className="font-display font-black text-[16px] text-[#0b0b0f] flex items-baseline justify-between gap-2 mb-2">
                  {r.title}
                  <small className="font-sans text-[12px] font-bold tracking-[0.04em] uppercase text-steel">{roundWhen(r.key)}</small>
                </h3>
                {cfp.filter((g) => g.round === r.key).map((g) => (
                  <BracketSlot key={g.slug} g={g} />
                ))}
              </div>
            ))}
          </div>
        </section>

        <MvSlot className="my-8" />

        <section>
          <SectionHead id="by-date" title="Every Game By Date" />
          <SectionNote>Each game opens its own page with both teams, their uniforms and the details of the game.</SectionNote>
          <div className="mt-2">
            {groups.map((grp, gi) => {
              sinceSlot += grp.games.length;
              // Mediavine in-feed spot between date groups, about every six games.
              const slot = sinceSlot >= 6 && gi < groups.length - 1;
              if (slot) sinceSlot = 0;
              const [y, m, d] = (grp.date ?? "").split("-").map(Number);
              const dow = grp.date ? DOW3[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] : "";
              return (
                <Fragment key={grp.date ?? "tbd"}>
                  <div className="grid grid-cols-[52px_minmax(0,1fr)] lg:grid-cols-[84px_minmax(0,1fr)] gap-3 py-4 border-t border-border first:border-t-0">
                    <div className="text-center pt-0.5">
                      {grp.date ? (
                        <>
                          <i className="block not-italic text-[11px] font-extrabold tracking-[0.12em] text-[#0025CC]">{MON3[m - 1]}</i>
                          <b className="block font-display font-black text-[26px] text-[#0b0b0f] leading-none">{d}</b>
                          <small className="block text-[11px] font-bold tracking-[0.08em] text-steel mt-0.5">{dow}</small>
                        </>
                      ) : (
                        <b className="block font-display font-black text-[18px] text-[#0b0b0f] leading-tight">TBD</b>
                      )}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                      {grp.games.map((g) => (
                        <BowlRow key={g.slug} g={g} />
                      ))}
                    </div>
                  </div>
                  {slot && <MvSlot className="my-4" />}
                </Fragment>
              );
            })}
          </div>
        </section>

        <section className="pt-8">
          <SectionHead id="how" title="How We Project Bowl Uniforms" />
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { n: "1", t: "Expected", d: "The bowl names a designated home team, which gets first choice of color. We project both looks from that and from each team's season, and mark them Expected." },
              { n: "2", t: "Confirmed", d: "Most teams post their bowl uniform in the days before the game. When they do, the label switches to Confirmed, with the team's post on the game page." },
              { n: "3", t: "Worn", d: "After kickoff we check the look against game photos and log what each team actually wore." },
            ].map((s) => (
              <div key={s.n} className="rounded-2xl bg-white border border-black/[0.07] px-4 py-4">
                <span className="w-7 h-7 rounded-full bg-[#0b0b0f] text-white font-extrabold text-[13px] flex items-center justify-center">{s.n}</span>
                <h3 className="font-display font-black text-[17px] text-[#0b0b0f] mt-2.5">{s.t}</h3>
                <p className="text-[15.5px] leading-relaxed text-[#3a3f48] mt-1">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="pt-9">
          <SectionHead title="Frequently Asked Questions" />
          <div className="border-t border-border mt-2">
            {faq.map((f) => (
              <div key={f.q} className="py-4 border-b border-border">
                <h3 className="font-display font-black text-[17.5px] leading-snug text-[#0b0b0f]">{f.q}</h3>
                <p className="text-[16px] leading-relaxed text-[#3a3f48] mt-1.5">{f.a}</p>
              </div>
            ))}
          </div>
          <p className="text-[15px] text-[#5b6474] mt-5">
            This weekend&apos;s games across every league are on{" "}
            <Link prefetch={false} href="/weekend" className="text-[#0025CC] font-bold underline underline-offset-[3px]">the Weekend Uniform Hub</Link>.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
