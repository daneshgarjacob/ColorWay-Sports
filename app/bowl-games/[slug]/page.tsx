import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MvSlot from "@/components/MvSlot";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Breadcrumbs from "@/components/browse/Breadcrumbs";
import { JerseyTile, StatusPill, TeamMark } from "@/components/hub/HubParts";
import { openSlotText } from "@/components/hub/BowlBits";
import {
  BOWL_SEASON,
  BOWL_TEAMS_SET,
  getBowlGame,
  getBowlGames,
  kickoffLabel,
  longDate,
  matchupTitle,
  whenLine,
  type BowlGame,
  type BowlSide,
} from "@/lib/bowlGames";

// One page per bowl or playoff game, all from one template and one data file
// (content/data/bowl-games-2026-27.json). Index budget (Jake 11/16): a page
// with no teams yet is thin, so it is noindex and left out of the sitemap
// until both team slots are filled (lib/bowlGames.ts `indexable`). It still
// exists so the hub can link to every game.

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getBowlGames().map((g) => ({ slug: g.slug }));
}

const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

function titleFor(g: BowlGame): string {
  if (g.awaySide && g.homeSide) {
    const vs = g.round === "cfp-first-round" ? "At" : "Vs.";
    return `${g.awaySide.name} ${vs} ${g.homeSide.name} Uniforms: What Both Teams Wear In The ${g.name}`;
  }
  const yr = g.date ? g.date.slice(0, 4) : BOWL_SEASON;
  return `${g.name} ${yr} Uniforms: Date, Site And What Both Teams Will Wear`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getBowlGame(slug);
  if (!g) return {};
  const title = titleFor(g);
  const when = g.date ? longDate(g.date) : "date to be set";
  const description = g.indexable
    ? `${matchupTitle(g)} in the ${g.name}, ${when}, ${g.stadium}: what both teams wear, the helmet, jersey and pants, projected or confirmed by each team.`
    : `The ${g.name}: ${when}, ${kickoffLabel(g)}${g.tv ? ` on ${g.tv}` : ""}, ${g.stadium}${g.city && g.city !== "On campus" ? `, ${g.city}` : ""}. Teams are set ${longDate(BOWL_TEAMS_SET)}, then both uniforms.`;
  return {
    title,
    description,
    alternates: { canonical: `/bowl-games/${g.slug}` },
    openGraph: { title, description, url: `/bowl-games/${g.slug}`, type: "article" },
    // Thin until the matchup is set: keep it out of the index (and the sitemap).
    ...(g.indexable ? {} : { robots: { index: false, follow: true } }),
  };
}

function SideCard({ s, g, role }: { s: BowlSide | null; g: BowlGame; role: "home" | "away" }) {
  const roleWord =
    g.round === "cfp-first-round" ? (role === "home" ? "Home · Higher Seed" : "Road") : role === "home" ? "Designated Home" : "Designated Road";
  if (!s) {
    return (
      <div className="text-center">
        <span className="flex aspect-square w-full max-w-[240px] mx-auto items-center justify-center rounded-[12px] border-[1.5px] border-dashed border-[#c4c8cf] bg-[#f7f8fa] font-display font-black text-[22px] text-[#9aa0aa]">TBD</span>
        <div className="font-display font-black text-[19px] text-[#8a8f98] mt-2.5">TBD</div>
        <div className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-steel mt-0.5">{roleWord}</div>
        <div className="text-[13.5px] text-[#5b6474] mt-1.5">{openSlotText(g, role)}</div>
      </div>
    );
  }
  return (
    <div className="text-center">
      <JerseyTile img={s.tile} logo={s.logo} mono={s.mono} alt={`${s.name}${s.look ? `, ${s.look}` : ""}`} className="w-full max-w-[240px] mx-auto" />
      <div className="flex items-center justify-center gap-2 mt-2.5 font-display font-black text-[19px] text-[#0b0b0f]">
        {s.tile && <TeamMark logo={s.logo} mono={s.mono} size={26} />}
        {s.raw.seed ? <small className="text-[13px] text-steel font-bold">{s.raw.seed}</small> : null}
        <span>{s.name}</span>
      </div>
      <div className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-steel mt-0.5 mb-2">{roleWord}</div>
      {s.look ? (
        <>
          <div className="text-[15px] leading-snug text-[#3a3f48] mb-2">{s.look}</div>
          {s.status && <StatusPill status={s.status} />}
        </>
      ) : (
        <div className="text-[14px] leading-snug text-[#5b6474]">Projection coming: see what {s.name} has worn this season below.</div>
      )}
    </div>
  );
}

/** Every jersey tile we hold for a team, so readers can see the options. */
function Closet({ s }: { s: BowlSide }) {
  const tiles = Object.entries(s.team?.closet ?? {});
  return (
    <div className="rounded-2xl bg-white border border-black/[0.07] px-4 py-4">
      <div className="flex items-center gap-2 font-display font-black text-[17px] text-[#0b0b0f]">
        <TeamMark logo={s.logo} mono={s.mono} size={24} />
        {s.name} Jerseys
      </div>
      {tiles.length ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
          {tiles.map(([color, src]) => (
            <figure key={color} className="m-0 text-center">
              <JerseyTile img={src} alt={`${s.name} ${color} jersey`} className="w-full" />
              <figcaption className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#5b6474] mt-1">{color}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="text-[15px] text-[#5b6474] mt-2">We do not have jersey photos for {s.name} yet.</p>
      )}
      {s.href && (
        <Link prefetch={false} href={s.href} className="inline-block mt-3 text-[14.5px] font-bold text-[#0025CC] hover:underline">
          {`${s.name} ${BOWL_SEASON.slice(0, 4)} Uniform Schedule`} &rarr;
        </Link>
      )}
    </div>
  );
}

export default async function BowlGamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = getBowlGame(slug);
  if (!g) notFound();

  const all = getBowlGames();
  const set = Boolean(g.awaySide && g.homeSide);
  const both = [g.awaySide, g.homeSide].filter(Boolean) as BowlSide[];
  const statuses = both.map((s) => s.status).filter(Boolean);
  const stage = statuses.includes("Worn") ? 4 : statuses.length === 2 && statuses.every((x) => x === "Confirmed") ? 3 : statuses.includes("Confirmed") ? 2 : 1;
  const place = `${g.stadium}${g.city && g.city !== "On campus" ? `, ${g.city}` : ""}`;
  // "Pasadena, Calif." already ends a sentence.
  const placeEnd = place.endsWith(".") ? place : `${place}.`;
  const dek = set
    ? `${g.homeSide!.name} is the ${g.round === "cfp-first-round" ? "home team" : "designated home team"} and gets first choice of color. ${both.every((s) => s.look) ? `${g.awaySide!.name}: ${lower(g.awaySide!.look!)}. ${g.homeSide!.name}: ${lower(g.homeSide!.look!)}.` : "Both looks are below as soon as we have them, Expected first, then Confirmed when the teams post them."}`
    : `The ${g.name} is ${g.date ? longDate(g.date) : "still waiting on a date"}${g.kickoff ? ` at ${kickoffLabel(g)}` : ""}${g.tv ? ` on ${g.tv}` : ""}, ${g.round === "cfp-first-round" ? "on the higher seed's campus" : `at ${placeEnd.slice(0, -1)}`}. ${
        g.round === "cfp-semifinal" || g.round === "cfp-championship"
          ? "The teams come out of the earlier playoff rounds, and each uniform goes up here as soon as the team is set."
          : g.round === "cfp-quarterfinal"
            ? `A top-four seed is placed here ${longDate(BOWL_TEAMS_SET)} to face a first-round winner, and each uniform goes up here as soon as the team is set.`
            : `The teams are set ${longDate(BOWL_TEAMS_SET)}, and both uniforms go up here that night.`
      }`;

  const faq = [
    {
      q: `When is the ${g.name}?`,
      a: g.date
        ? `${longDate(g.date)}, ${g.date.slice(0, 4)}${g.kickoff ? `, at ${kickoffLabel(g)}` : `. ${g.timeNote ?? "The kickoff time is still to be set"}.`}${g.tv ? ` It is on ${g.tv}.` : ""}`
        : `The date is still to be set. It will be on ${g.tv ?? "TV"} from ${placeEnd}`,
    },
    {
      q: `Where is the ${g.name} played?`,
      a: g.round === "cfp-first-round" ? "On the campus of the higher-seeded team, in its home stadium." : `At ${placeEnd}`,
    },
    ...(set
      ? both.map((s) => ({
          q: `What is ${s.name} wearing in the ${g.name}?`,
          a: s.look
            ? `${s.look} (${(s.status ?? "Expected").toLowerCase()}). ${s.status === "Confirmed" ? "The team has posted it." : "We switch it to Confirmed when the team posts its look."}`
            : `${s.name}'s look goes up here as soon as we have it. Its jerseys from this season are shown on this page.`,
        }))
      : [
          {
            q: `Who plays in the ${g.name}?`,
            a:
              g.round === "cfp-quarterfinal"
                ? `A top-four seed is placed here on ${longDate(BOWL_TEAMS_SET)} and plays the winner of a first-round game. This page fills in each team and its uniform as soon as it is known.`
                : g.round === "cfp-semifinal" || g.round === "cfp-championship"
                  ? `The winners of the earlier playoff rounds. This page fills in each team and its uniform as soon as it is known.`
                  : `The matchup is set on ${longDate(BOWL_TEAMS_SET)}. This page fills in both teams and their uniforms that night.`,
          },
        ]),
    {
      q: "Who picks jersey colors at a bowl game?",
      a: "Each bowl names a designated home team, and that team gets first choice of color. The other team usually wears white.",
    },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  // More games: the same round for playoff games, otherwise the games either side in date order.
  const i = all.findIndex((x) => x.slug === g.slug);
  const more = (g.isCfp ? all.filter((x) => x.isCfp && x.slug !== g.slug && x.round === g.round) : [])
    .concat(all.slice(Math.max(0, i - 2), i), all.slice(i + 1, i + 3))
    .filter((x, k, arr) => x.slug !== g.slug && arr.findIndex((y) => y.slug === x.slug) === k)
    .slice(0, 4);

  return (
    <>
      <Header />
      <main className="max-w-[1140px] mx-auto px-4 lg:px-8 pb-10">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="max-w-[760px] mx-auto">
          <div className="pt-5 flex items-center justify-between gap-3 text-[13px]">
            <Breadcrumbs crumbs={[{ label: "Home", href: "/" }, { label: "Bowl Season", href: "/bowl-games" }, { label: g.name }]} />
            <b className="text-[11px] tracking-[0.14em] text-[#0b0b0f] whitespace-nowrap">COLLEGE</b>
          </div>

          <section className="pt-4">
            <span className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[#0025CC]">
              {g.isCfp ? g.roundLabel : "Bowl Game"} · {g.city === "On campus" ? "On Campus" : g.city}
            </span>
            <h1 className="font-display font-black text-[32px] lg:text-[42px] leading-[1.1] tracking-[-0.02em] text-[#0b0b0f] mt-2.5 mb-3.5">{titleFor(g)}</h1>
            <p className="text-[18px] leading-relaxed text-[#2a2a2a]">{dek}</p>
            <div className="mt-3.5 text-[13px] text-steel">
              By <b className="text-[#0b0b0f] font-semibold">ColorWay Sports Staff</b>
            </div>
          </section>

          <div className="mt-5 grid grid-cols-2 gap-px bg-border border border-border rounded-2xl overflow-hidden">
            {[
              { k: "Kickoff", v: g.date ? `${whenLine(g).split(" · ")[0]}, ${kickoffLabel(g)}` : g.timeNote ?? "To be set" },
              { k: "TV", v: g.tv ?? "Set with the kickoff time" },
              { k: "Stadium", v: place },
              { k: g.round === "cfp-first-round" ? "Host" : "Home Team", v: g.homeSide ? `${g.homeSide.name}${g.round === "cfp-first-round" ? "" : " (first pick of color)"}` : openSlotText(g) },
            ].map((x) => (
              <div key={x.k} className="bg-white px-3.5 py-3">
                <i className="block not-italic text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-steel">{x.k}</i>
                <b className="block font-display font-black text-[16px] leading-tight text-[#0b0b0f] mt-0.5">{x.v}</b>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-[18px] bg-white border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#eef0f4]">
              <span className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[#0b0b0f]">{g.name}</span>
              <em className="not-italic text-[12px] font-bold text-steel">
                {!set ? (g.round === "cfp-semifinal" || g.round === "cfp-championship" ? "Teams set by earlier rounds" : "Teams set " + longDate(BOWL_TEAMS_SET).replace(/^\w+, /, "")) : statuses.length === 2 && statuses[0] === statuses[1] ? `Both looks ${statuses[0]}` : ""}
              </em>
            </div>
            <div className="grid grid-cols-2 gap-3 p-4">
              <SideCard s={g.awaySide} g={g} role="away" />
              <SideCard s={g.homeSide} g={g} role="home" />
            </div>
            {g.note && <p className="px-4 pb-4 text-[15px] leading-relaxed text-[#3a3f48]">{g.note}</p>}
          </div>

          <h2 className="font-display font-black text-[23px] text-[#0b0b0f] mt-9">Where Each Look Stands</h2>
          <div className="mt-3 rounded-2xl bg-white border border-black/[0.07] px-4 py-4">
            <ol className="grid grid-cols-4 gap-1.5 m-0 p-0 list-none">
              {["Expected from the season", "Team posts the look", "Confirmed", "Worn, logged after the game"].map((t, k) => {
                const on = set && k + 1 === stage;
                return (
                  <li key={t} className={`text-center text-[12.5px] leading-tight ${on ? "text-[#0b0b0f] font-extrabold" : "text-steel font-semibold"}`}>
                    <span className={`flex items-center justify-center w-7 h-7 mx-auto mb-1.5 rounded-full border-2 text-[12px] font-extrabold ${on ? "bg-[#0b0b0f] border-[#0b0b0f] text-white" : "bg-white border-[#d5d9e0] text-[#9aa0aa]"}`}>{k + 1}</span>
                    {t}
                  </li>
                );
              })}
            </ol>
            {!set && (
              <p className="text-[15px] leading-relaxed text-[#3a3f48] mt-3.5">
                Once the teams are named, we project each look from the bowl&apos;s home and road designation and what each team wore this season, then switch it to Confirmed when the team posts it.
              </p>
            )}
          </div>

          {both.some((s) => s.raw.note) && (
            <div className="mt-6 space-y-3">
              {both.filter((s) => s.raw.note).map((s) => (
                <p key={s.name} className="text-[17px] leading-[1.7] text-[#2a2a2a]">
                  <strong>{s.name}{s.look ? `: ${s.look}` : ""}{s.status ? ` (${s.status})` : ""}.</strong> {s.raw.note}
                </p>
              ))}
            </div>
          )}

          <MvSlot className="my-8" />

          {both.length > 0 && (
            <>
              <h2 className="font-display font-black text-[23px] text-[#0b0b0f] mt-2">{both.length === 2 ? "Both Teams' Jerseys" : "The Jerseys So Far"}</h2>
              <div className="mt-3 grid gap-3">
                {both.map((s) => (
                  <Closet key={s.name} s={s} />
                ))}
              </div>
            </>
          )}

          <h2 className="font-display font-black text-[23px] text-[#0b0b0f] mt-9">Frequently Asked Questions</h2>
          <div className="border-t border-border mt-3">
            {faq.map((f) => (
              <div key={f.q} className="py-4 border-b border-border">
                <h3 className="font-display font-black text-[17.5px] leading-snug text-[#0b0b0f]">{f.q}</h3>
                <p className="text-[16px] leading-relaxed text-[#3a3f48] mt-1.5">{f.a}</p>
              </div>
            ))}
          </div>

          <h2 className="font-display font-black text-[23px] text-[#0b0b0f] mt-9">{g.isCfp ? "More Playoff Games" : "More Bowl Games"}</h2>
          <div className="mt-3 grid grid-flow-col auto-cols-[78%] sm:auto-cols-[48%] gap-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4 pb-1 lg:mx-0 lg:px-0">
            {more.map((x) => (
              <Link key={x.slug} prefetch={false} href={`/bowl-games/${x.slug}`} className="rounded-2xl bg-white border border-black/[0.07] px-3.5 py-3 hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-shadow">
                <span className="block text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#0025CC]">{x.isCfp ? x.roundLabel : "Bowl"} · {x.date ? whenLine(x).split(" · ")[0] : "Date TBD"}</span>
                <span className="block font-display font-black text-[16.5px] text-[#0b0b0f] mt-1.5 leading-tight">{x.name}</span>
                <span className="flex items-center gap-1.5 text-[14px] font-semibold text-[#5b6474] mt-1.5">
                  {x.awaySide && <TeamMark logo={x.awaySide.logo} mono={x.awaySide.mono} size={18} />}
                  {matchupTitle(x)}
                  {x.homeSide && <TeamMark logo={x.homeSide.logo} mono={x.homeSide.mono} size={18} />}
                </span>
              </Link>
            ))}
          </div>
          <p className="mt-6">
            <Link prefetch={false} href="/bowl-games" className="text-[15px] font-bold text-[#0025CC] hover:underline">
              &larr; Every bowl and playoff game
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
