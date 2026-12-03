"use client";

import { useMemo, useState } from "react";

// Find Your Team for the hub pages: league tabs plus a type-to-filter box.
// Every logo jumps to that team's game further down the same page, so it
// needs no data of its own beyond the list the server hands it.

export type FindTeam = { league: string; name: string; logo?: string; mono?: string; anchor: string };

export default function FindYourTeam({
  teams,
  leagues,
  placeholder = "Find a team",
  emptyText = "No team by that name plays this weekend.",
}: {
  teams: FindTeam[];
  leagues: { key: string; label: string }[];
  placeholder?: string;
  emptyText?: string;
}) {
  const present = leagues.filter((l) => teams.some((t) => t.league === l.key));
  const [tab, setTab] = useState(present[0]?.key ?? "");
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle) return teams.filter((t) => t.name.toLowerCase().includes(needle));
    return teams.filter((t) => t.league === tab);
  }, [teams, tab, q]);

  if (!teams.length) return null;
  return (
    <div className="mt-6 rounded-[18px] bg-white border border-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_rgba(0,0,0,0.05)] p-4 lg:px-6 lg:py-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="font-display font-black text-[19px] text-[#0b0b0f]">Find Your Team</h2>
        <label className="flex items-center gap-2 rounded-xl border border-[#d9dde3] bg-[#fafbfc] px-3.5 py-2.5 lg:w-[360px] focus-within:border-[#0025CC]">
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" className="text-[#8a8f98] flex-shrink-0" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <span className="sr-only">{placeholder}</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-transparent text-[16px] text-[#0b0b0f] placeholder:text-[#8a8f98] outline-none"
          />
        </label>
      </div>
      {!q && present.length > 1 && (
        <div className="flex gap-1.5 mt-3.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
          {present.map((l) => {
            const on = l.key === tab;
            return (
              <button
                key={l.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(l.key)}
                className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-display font-extrabold text-[14px] whitespace-nowrap transition-colors ${on ? "bg-[#0b0b0f] text-white border-[#0b0b0f]" : "bg-white text-[#0b0b0f] border-border hover:border-[#0b0b0f]"}`}
              >
                {l.label}
                <small className={`font-sans font-semibold text-[12px] ${on ? "text-white/65" : "text-steel"}`}>
                  {teams.filter((t) => t.league === l.key).length}
                </small>
              </button>
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-12 gap-1.5 mt-3.5">
        {shown.map((t) => (
          <a
            key={`${t.league}-${t.name}`}
            href={`#${t.anchor}`}
            title={t.name}
            className="group flex flex-col items-center justify-center gap-1 rounded-[10px] border border-[#eef0f4] bg-white px-1 py-2 hover:border-[#0025CC] transition-colors"
          >
            {t.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={t.logo} alt="" className="w-9 h-9 object-contain" loading="lazy" />
            ) : (
              <span className="w-9 h-9 rounded-full bg-[#eef0f4] text-[#5b6474] text-[10px] font-extrabold flex items-center justify-center">{(t.mono ?? t.name).slice(0, 4)}</span>
            )}
            <span className="text-[11.5px] font-semibold text-[#3a3f48] leading-tight text-center line-clamp-1 w-full group-hover:text-[#0025CC]">{t.name}</span>
          </a>
        ))}
        {!shown.length && <p className="col-span-full text-[15px] text-[#5b6474] py-2">{emptyText}</p>}
      </div>
    </div>
  );
}
