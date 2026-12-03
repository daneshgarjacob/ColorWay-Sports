import Link from "next/link";
import type { HubGame, HubSide } from "@/lib/weekendHub";
import { JerseyTile, StatusPill, TeamMark } from "./HubParts";

// One game on the Weekend Uniform Hub: both teams' jerseys side by side, the
// look in words and a status label from the data. Special looks get a royal
// top rule and a tag; our matchup grade shows only when we have one.

function Side({ s }: { s: HubSide }) {
  const inner = (
    <>
      <JerseyTile img={s.img} logo={s.logo} mono={s.mono} cover={s.cover} alt={`${s.name}${s.look ? `, ${s.look}` : ""}`} size={84} />
      <span className="mt-2.5 flex items-center justify-center gap-1.5 min-w-0 max-w-full">
        {s.img && <TeamMark logo={s.logo} mono={s.mono} size={22} />}
        <span className="font-display font-black text-[17px] leading-tight text-[#0b0b0f] text-left min-w-0">{s.name}</span>
      </span>
      {s.look && <span className="block text-[14.5px] leading-snug text-[#3a3f48] mt-1 mb-2">{s.look}</span>}
      {s.status && <StatusPill status={s.status} />}
    </>
  );
  const cls = "flex flex-col items-center text-center min-w-0 flex-1";
  return s.href ? (
    <Link prefetch={false} href={s.href} className={`${cls} group`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export default function HubGameCard({ g }: { g: HubGame }) {
  const top = [g.time, g.tv, g.place].filter(Boolean).join(" · ");
  return (
    <article
      id={g.id}
      className={`scroll-mt-24 rounded-2xl bg-white border border-black/[0.07] shadow-[0_1px_3px_rgba(0,0,0,0.04)] px-3.5 pt-3 pb-2.5 flex flex-col ${g.special ? "shadow-[inset_0_3px_0_#0025CC,0_1px_3px_rgba(0,0,0,0.04)]" : ""}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3 min-h-[22px]">
        <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-steel flex items-center gap-1.5 min-w-0 leading-snug">
          {g.labelLogo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={g.labelLogo} alt="" className="w-5 h-5 object-contain flex-shrink-0" />
          )}
          <span className="min-w-0">
            {g.label && <b className="text-[#0b0b0f] font-extrabold">{g.label}</b>}
            {g.label && top && " · "}
            {top}
          </span>
        </span>
        <span className="flex items-center gap-1.5 flex-shrink-0">
          {g.tag && <span className="text-[10px] font-extrabold uppercase tracking-[0.08em] bg-[#0025CC] text-white rounded-[5px] px-[7px] py-[3px] whitespace-nowrap">{g.tag}</span>}
          {g.grade && (
            <span className="font-display font-black text-[13px] text-[#0b0b0f] border-[1.5px] border-[#0b0b0f] rounded-md px-1.5 leading-[1.3] whitespace-nowrap" title="Our matchup grade">
              <small className="font-sans text-[9px] tracking-[0.08em] font-extrabold text-steel mr-1">GRADE</small>
              {g.grade}
            </span>
          )}
        </span>
      </div>
      <div className="flex items-start gap-1 flex-1">
        <Side s={g.away} />
        <span className="font-display font-black text-[12px] tracking-[0.12em] uppercase text-steel pt-9 w-6 text-center flex-shrink-0">{g.joiner}</span>
        <Side s={g.home} />
      </div>
      {g.score && <div className="text-center text-[13.5px] font-bold text-[#0b0b0f] mt-2">Final: {g.score}</div>}
      {g.link && (
        <div className="border-t border-[#eef0f4] mt-3 pt-2 text-center">
          <Link prefetch={false} href={g.link.href} className="text-[14px] font-bold text-[#0025CC] hover:underline">
            {g.link.label} <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      )}
    </article>
  );
}

/** A plain row for the games with standard looks (NBA and NHL), so the list stays short. */
export function HubGameRow({ g }: { g: HubGame }) {
  const look = (s: HubSide) => (s.look ? `${s.name}: ${s.look.charAt(0).toLowerCase()}${s.look.slice(1)}` : s.name);
  return (
    <div id={g.id} className="scroll-mt-24 flex items-center gap-3 px-4 py-3 border-t border-[#eef0f4] first:border-t-0">
      <div className="flex items-center -space-x-1.5 flex-shrink-0">
        <TeamMark logo={g.away.logo} mono={g.away.mono} size={26} />
        <TeamMark logo={g.home.logo} mono={g.home.mono} size={26} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-display font-black text-[16px] leading-tight text-[#0b0b0f]">
          {g.home.href ? (
            <Link prefetch={false} href={g.home.href} className="hover:text-[#0025CC]">
              {g.away.name} at {g.home.name}
            </Link>
          ) : (
            `${g.away.name} at ${g.home.name}`
          )}
        </div>
        <div className="text-[14px] leading-snug text-[#5b6474] mt-0.5">
          {look(g.away)} · {look(g.home)}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        {g.home.status && <StatusPill status={g.home.status} />}
        {g.grade && <span className="text-[12px] font-bold text-[#0b0b0f]">Grade {g.grade}</span>}
      </div>
    </div>
  );
}
