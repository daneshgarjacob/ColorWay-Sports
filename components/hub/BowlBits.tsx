import Link from "next/link";
import type { BowlGame, BowlSide } from "@/lib/bowlGames";
import { whenLine, shortDay, BOWL_TEAMS_SET } from "@/lib/bowlGames";
import { StatusPill, TeamMark } from "./HubParts";

// Bowl hub pieces: a bracket slot and a list row. Both read straight from
// lib/bowlGames.ts, so an empty slot (TBD) and a set one use the same markup.

/** "Set Sunday, December 6" for an open slot before selection day. */
export function openSlotText(g: BowlGame, role: "home" | "away" = "home"): string {
  if (g.round === "cfp-first-round") return `Seeds set ${shortDay(BOWL_TEAMS_SET)}`;
  // Quarterfinals: a top-four seed waits for a first-round winner.
  if (g.round === "cfp-quarterfinal") return role === "home" ? `Top-4 seed set ${shortDay(BOWL_TEAMS_SET)}` : "First-round winner";
  if (g.round === "cfp-semifinal") return "Quarterfinal winner";
  if (g.round === "cfp-championship") return "Semifinal winner";
  return `Set ${shortDay(BOWL_TEAMS_SET)}`;
}

function TeamLine({ s, g, dark, role }: { s: BowlSide | null; g: BowlGame; dark?: boolean; role: "home" | "away" }) {
  return (
    <div className={`flex items-center justify-between gap-2 pt-2.5 mt-2.5 border-t ${dark ? "border-white/15" : "border-[#eef0f4]"}`}>
      <span className={`flex items-center gap-2 font-bold text-[15px] flex-shrink-0 max-w-[60%] ${s ? (dark ? "text-white" : "text-[#0b0b0f]") : dark ? "text-white/75" : "text-[#8a8f98]"}`}>
        {s ? (
          <TeamMark logo={s.logo} mono={s.mono} size={26} />
        ) : (
          <span aria-hidden="true" className={`w-[26px] h-[26px] rounded-full border-[1.5px] border-dashed flex-shrink-0 ${dark ? "border-white/35" : "border-[#c4c8cf]"}`} />
        )}
        <span className="truncate">
          {s?.raw.seed ? <small className="text-[12px] font-semibold opacity-60 mr-1">{s.raw.seed}</small> : null}
          {s ? s.name : "TBD"}
        </span>
      </span>
      {s?.status ? (
        <StatusPill status={s.status} />
      ) : (
        <span className={`min-w-0 text-[12px] font-semibold text-right leading-tight ${dark ? "text-white/55" : "text-[#9aa0aa]"}`}>{s ? "" : openSlotText(g, role)}</span>
      )}
    </div>
  );
}

export function BracketSlot({ g }: { g: BowlGame }) {
  const final = g.round === "cfp-championship";
  return (
    <Link
      prefetch={false}
      href={`/bowl-games/${g.slug}`}
      className={`block rounded-2xl px-3.5 py-3 mb-2.5 transition-shadow ${final ? "bg-gradient-to-br from-[#0b0b0f] via-[#0f1a4a] to-[#0025CC] text-white" : "bg-white border border-black/[0.07] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]"}`}
    >
      <div className={`font-display font-black leading-tight ${final ? "text-[18px] text-white" : "text-[16.5px] text-[#0b0b0f]"}`}>{g.name}</div>
      <div className={`text-[13px] mt-0.5 leading-snug ${final ? "text-white/70" : "text-steel"}`}>
        {whenLine(g)}
        <br />
        {g.stadium}
        {g.city && g.city !== "On campus" ? `, ${g.city}` : ""}
      </div>
      <TeamLine s={g.awaySide} g={g} dark={final} role="away" />
      <TeamLine s={g.homeSide} g={g} dark={final} role="home" />
    </Link>
  );
}

const CFP_TAG: Partial<Record<BowlGame["round"], string>> = {
  "cfp-first-round": "First Round",
  "cfp-quarterfinal": "Quarterfinal",
  "cfp-semifinal": "Semifinal",
  "cfp-championship": "Title Game",
};

function Mini({ s }: { s: BowlSide | null }) {
  return (
    <span className={`flex items-center gap-1.5 min-w-0 ${s ? "text-[#0b0b0f]" : "text-[#8a8f98]"}`}>
      {s ? <TeamMark logo={s.logo} mono={s.mono} size={20} /> : <span aria-hidden="true" className="w-[18px] h-[18px] rounded-full border-[1.5px] border-dashed border-[#c4c8cf] flex-shrink-0" />}
      <span className="truncate">{s ? s.name : "TBD"}</span>
    </span>
  );
}

export function BowlRow({ g }: { g: BowlGame }) {
  const tag = CFP_TAG[g.round];
  const statuses = [g.awaySide?.status, g.homeSide?.status].filter(Boolean);
  return (
    <Link
      prefetch={false}
      href={`/bowl-games/${g.slug}`}
      id={g.slug}
      className={`scroll-mt-24 block min-w-0 rounded-xl bg-white border border-black/[0.07] px-3.5 py-3 hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-shadow ${g.isCfp ? "shadow-[inset_3px_0_0_#0025CC]" : ""}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <b className="font-display font-black text-[17px] leading-tight text-[#0b0b0f]">
          {g.name}
          {tag && g.round !== "cfp-first-round" && g.round !== "cfp-championship" && (
            <span className="ml-1.5 align-[2px] text-[10px] font-extrabold tracking-[0.08em] uppercase bg-[#0025CC] text-white rounded px-1.5 py-0.5">{tag}</span>
          )}
        </b>
        <span aria-hidden="true" className="text-[18px] font-bold text-[#0025CC] leading-none">&rarr;</span>
      </div>
      <div className="text-[13.5px] text-steel mt-0.5">
        {[g.kickoff ? whenLine(g).split(" · ").slice(1).join(" · ") : g.timeNote, `${g.stadium === "Higher seed's stadium" ? "Higher seed's campus" : `${g.stadium}, ${g.city}`}`].filter(Boolean).join(" · ")}
      </div>
      <div className="flex items-center gap-2 mt-2.5 text-[15px] font-semibold">
        <Mini s={g.awaySide} />
        <span className="text-[12px] text-[#b0b5bd] flex-shrink-0">{g.round === "cfp-first-round" ? "at" : "vs."}</span>
        <Mini s={g.homeSide} />
        {statuses.length > 0 && <StatusPill status={statuses[0]!} className="ml-auto" />}
      </div>
    </Link>
  );
}
