"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  autoProtect,
  byValue,
  checkRules,
  countFor,
  eligible,
  makeContext,
  makePick,
  newDraft,
  onTheClock,
  runUntilYou,
  shareText,
  stopAt14,
  NEW_TEAMS,
  NEW_TEAM_NAME,
  MAX_PICKS,
  MIN_PICKS,
  PROTECT_MAX,
  type DraftState,
  type NewTeam,
  type XPlayer,
  type XTeam,
} from "@/lib/expansionDraft";
import { nbaAccent } from "@/lib/nbaTeamColors";

const STORE_KEY = "cw-nba-expansion-draft-v1";
const BRAND = "#0025CC";
const NAVY = "#0a1f4d";
// The new clubs have no names, logos or colors. Neutral site colors only.
const NEW_COLOR: Record<NewTeam, string> = { LV: NAVY, SEA: "#4b5563" };

type Step = "team" | "protect" | "draft";
type Saved = { step: Step; team: string | null; prot: string[]; first: NewTeam; gm: NewTeam | null; draft: DraftState | null };

const coin = (): NewTeam => (Math.random() < 0.5 ? "LV" : "SEA");
const logo = (slug: string) => `/logos/teams/nba-${slug}.png`;
const nick = (name: string) => name.split(" ").slice(-1)[0];

function statLine(p: XPlayer): string {
  if (!p.gp) return "No games this season";
  return `${p.pts} pts · ${p.reb} reb · ${p.ast} ast · ${p.gp} games`;
}

function TeamLogo({ slug, size = 28 }: { slug: string; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={logo(slug)} alt="" width={size} height={size} loading="lazy" style={{ width: size, height: size, objectFit: "contain", flexShrink: 0 }} />;
}

function NewBadge({ t, small }: { t: NewTeam; small?: boolean }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-md font-black text-white shrink-0 ${small ? "text-[10px] px-1.5 py-0.5" : "text-[11px] px-2 py-1"}`} style={{ background: NEW_COLOR[t] }}>
      {t === "LV" ? "LV" : "SEA"}
    </span>
  );
}

export default function ExpansionDraftSimulator({ teams }: { teams: XTeam[] }) {
  const [step, setStep] = useState<Step>("team");
  const [team, setTeam] = useState<string | null>(null);
  const [prot, setProt] = useState<string[]>([]);
  const [first, setFirst] = useState<NewTeam>("LV");
  const [gm, setGm] = useState<NewTeam | null>(null);
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const teamBySlug = useMemo(() => new Map(teams.map((t) => [t.slug, t])), [teams]);
  const yours = team ? teamBySlug.get(team) ?? null : null;
  const ctx = useMemo(() => makeContext(teams, team, prot), [teams, team, prot]);

  // Restore saved progress (client only, after hydration).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as Saved;
        const t = s.team ? teamBySlug.get(s.team) : undefined;
        if (t) {
          const ids = new Set(t.players.map((p) => p.id));
          const p = (s.prot ?? []).filter((id) => ids.has(id)).slice(0, PROTECT_MAX);
          const known = new Set(teams.flatMap((x) => x.players.map((y) => y.id)));
          const okDraft = s.draft && Array.isArray(s.draft.picks) && s.draft.picks.every((k) => known.has(k.playerId)) ? s.draft : null;
          /* eslint-disable react-hooks/set-state-in-effect */
          setTeam(t.slug);
          setProt(p);
          setFirst(s.first === "SEA" ? "SEA" : "LV");
          setGm(s.gm === "LV" || s.gm === "SEA" ? s.gm : null);
          setDraft(okDraft);
          setStep(s.step === "draft" && okDraft ? "draft" : s.step === "team" ? "team" : "protect");
        } else {
          setFirst(coin());
        }
      } else {
        setFirst(coin());
      }
    } catch {}
    setMounted(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [teams, teamBySlug]);

  useEffect(() => {
    if (!mounted) return;
    const s: Saved = { step, team, prot, first, gm, draft };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch {}
  }, [mounted, step, team, prot, first, gm, draft]);

  const scrollTop = () => {
    const el = document.getElementById("xdraft");
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: "smooth" });
  };

  // ---------- step actions ----------
  const pickTeam = (slug: string) => {
    if (slug !== team) {
      setProt([]);
      setDraft(null);
    }
    setTeam(slug);
    setStep("protect");
    scrollTop();
  };

  const toggle = (id: string) => {
    setProt((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= PROTECT_MAX ? cur : [...cur, id]));
    setDraft(null);
  };

  const autoFill = () => {
    if (!yours) return;
    const ranked = autoProtect(yours);
    setProt((cur) => {
      const next = [...cur];
      for (const id of ranked) if (next.length < PROTECT_MAX && !next.includes(id)) next.push(id);
      return next;
    });
    setDraft(null);
  };

  const start = useCallback((f: NewTeam, g: NewTeam | null) => {
    setDraft(runUntilYou(ctx, newDraft(f), g));
    setQuery("");
    setShowAll(false);
  }, [ctx]);

  const runDraft = () => {
    start(first, gm);
    setStep("draft");
    scrollTop();
  };

  const reroll = () => {
    const f = coin();
    setFirst(f);
    start(f, gm);
  };

  const setGmMode = (g: NewTeam | null) => {
    setGm(g);
    start(first, g);
  };

  const youPick = (id: string) => {
    if (!draft || !gm) return;
    const after = makePick(ctx, draft, gm, id, "you");
    setDraft(runUntilYou(ctx, after, gm));
  };

  const youStop = () => {
    if (!draft || !gm) return;
    setDraft(runUntilYou(ctx, stopAt14(ctx, draft, gm), gm));
  };

  const finishForMe = () => {
    if (!draft) return;
    setDraft(runUntilYou(ctx, draft, null));
  };

  const startOver = () => {
    setStep("team");
    setTeam(null);
    setProt([]);
    setDraft(null);
    setGm(null);
    setFirst(coin());
    scrollTop();
  };

  // ---------- derived ----------
  const clock = draft ? onTheClock(ctx, draft) : null;
  const over = !!draft && clock === null;
  const lost = draft && team ? draft.picks.find((p) => p.from === team) : undefined;
  const ruleErrors = draft && over ? checkRules(ctx, draft) : [];
  const pool = draft && clock ? eligible(ctx, draft) : [];
  const q = query.trim().toLowerCase();
  const filteredPool = q ? pool.filter((p) => p.n.toLowerCase().includes(q) || (teamBySlug.get(ctx.playerTeam.get(p.id) ?? "")?.name ?? "").toLowerCase().includes(q)) : pool;
  const shownPool = showAll || q ? filteredPool : filteredPool.slice(0, 25);

  const share = async () => {
    if (!draft || !team) return;
    const url = `${window.location.origin}/nba-expansion-draft`;
    const text = shareText(ctx, draft, team, prot);
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (nav.share) {
      try { await nav.share({ title: "NBA Expansion Draft Simulator", text, url }); return; } catch {}
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const accent = team ? nbaAccent(team) : NAVY;

  // ---------- render ----------
  const steps: { id: Step; label: string }[] = [
    { id: "team", label: "Pick your team" },
    { id: "protect", label: "Protect 8" },
    { id: "draft", label: "Run the draft" },
  ];
  const stepIdx = steps.findIndex((s) => s.id === step);

  return (
    <div id="xdraft" className="not-prose">
      {/* progress */}
      <ol className="grid grid-cols-3 gap-1.5 mb-5" aria-label="Steps">
        {steps.map((s, i) => {
          const reachable = i === 0 || (i === 1 && !!team) || (i === 2 && !!draft);
          const active = i === stepIdx;
          return (
            <li key={s.id}>
              <button
                type="button"
                disabled={!reachable}
                onClick={() => reachable && setStep(s.id)}
                className="w-full rounded-lg px-2 py-2 text-left transition disabled:cursor-default"
                style={{ background: active ? NAVY : i < stepIdx ? "#e8eefc" : "#f3f4f6", color: active ? "#fff" : i < stepIdx ? NAVY : "#9ca3af" }}
                aria-current={active ? "step" : undefined}
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">Step {i + 1}</span>
                <span className="block text-[13px] font-extrabold leading-tight">{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* STEP 1: team */}
      {step === "team" && (
        <section>
          <h2 className="text-xl font-extrabold mb-1" style={{ color: NAVY }}>Pick your team</h2>
          <p className="text-sm text-gray-500 mb-4">You run this club&apos;s protected list. The computer sets the other 29.</p>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {teams.map((t) => {
              const sel = t.slug === team;
              return (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => pickTeam(t.slug)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border bg-white px-1 py-3 transition hover:border-[#0025CC] hover:bg-blue-50 active:scale-[0.98]"
                  style={{ borderColor: sel ? BRAND : "#e5e7eb", boxShadow: sel ? `0 0 0 2px ${BRAND}` : undefined }}
                >
                  <TeamLogo slug={t.slug} size={40} />
                  <span className="text-[11px] sm:text-[12px] font-bold leading-tight text-center text-gray-800">{t.name.replace("Los Angeles", "LA")}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* STEP 2: protect */}
      {step === "protect" && yours && (
        <section>
          <div className="rounded-2xl px-4 py-3 mb-3 flex items-center gap-3 text-white" style={{ background: accent }}>
            <span className="rounded-lg bg-white p-1"><TeamLogo slug={yours.slug} size={34} /></span>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">Your team</div>
              <div className="text-lg font-extrabold leading-tight truncate">{yours.name}</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black tabular-nums leading-none">{prot.length}<span className="text-base opacity-70">/{PROTECT_MAX}</span></div>
              <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">Protected</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <button type="button" onClick={autoFill} disabled={prot.length >= PROTECT_MAX} className="px-3.5 py-2 rounded-lg text-[13px] font-bold text-white disabled:opacity-40" style={{ background: BRAND }}>Auto-fill</button>
            <button type="button" onClick={() => { setProt([]); setDraft(null); }} disabled={!prot.length} className="px-3.5 py-2 rounded-lg text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 disabled:opacity-40">Clear</button>
            <span className="text-[12px] text-gray-500">
              Tap a player to lock him. <strong className="text-gray-800">{yours.players.length - prot.length} exposed</strong>
            </span>
          </div>
          <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden">
            {[...yours.players].sort(byValue).map((p) => {
              const on = prot.includes(p.id);
              const full = !on && prot.length >= PROTECT_MAX;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    aria-pressed={on}
                    disabled={full}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-left transition disabled:cursor-not-allowed"
                    style={{ background: on ? "#eef3ff" : "#fff", opacity: full ? 0.55 : 1 }}
                  >
                    <span className="inline-flex items-center justify-center rounded-md text-[12px] font-black tabular-nums shrink-0" style={{ width: 32, height: 28, background: on ? accent : "#f3f4f6", color: on ? "#fff" : "#6b7280" }}>
                      {p.j ?? "-"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold text-gray-900 truncate">{p.n}</span>
                      <span className="block text-[11px] leading-snug text-gray-500">{p.pos}{p.age != null ? ` · age ${p.age}` : ""} · {statLine(p)}</span>
                    </span>
                    <span className="text-[10px] font-bold text-gray-400 tabular-nums shrink-0" title="Simulator value (see How the simulator picks)">{p.v.toFixed(1)}</span>
                    <span className="shrink-0 w-[74px] text-right">
                      {on ? (
                        <span className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-extrabold text-white" style={{ background: accent }}>
                          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M2 5V3.5a3 3 0 0 1 6 0V5h.5A1.5 1.5 0 0 1 10 6.5v4A1.5 1.5 0 0 1 8.5 12h-7A1.5 1.5 0 0 1 0 10.5v-4A1.5 1.5 0 0 1 1.5 5H2Zm1.5 0h3V3.5a1.5 1.5 0 0 0-3 0V5Z" fill="currentColor" /></svg>
                          Locked
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full px-2 py-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200">Exposed</span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-[11px] text-gray-400 mt-2">Small gray number = the simulator&apos;s value score, explained below. It is a formula, not our ranking of players.</p>
          <div className="sticky bottom-3 z-10 mt-4">
            <button type="button" onClick={runDraft} className="w-full rounded-xl px-5 py-3.5 text-[15px] font-extrabold text-white shadow-lg active:scale-[0.99]" style={{ background: BRAND }}>
              {prot.length < PROTECT_MAX ? `Run the draft with ${prot.length} protected →` : "Run the draft →"}
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: draft */}
      {step === "draft" && yours && draft && (
        <section>
          {/* controls */}
          <div className="rounded-xl border border-gray-200 bg-white p-3 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-[13px] text-gray-600">
                Coin flip: <strong style={{ color: NAVY }}>{NEW_TEAM_NAME[draft.first]}</strong> picks first
              </div>
              <button type="button" onClick={reroll} className="px-3 py-1.5 rounded-lg text-[12px] font-bold text-gray-700 bg-gray-100 hover:bg-gray-200">Reroll coin flip</button>
            </div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Be the GM</div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Who makes the picks">
              {([null, "LV", "SEA"] as (NewTeam | null)[]).map((g) => {
                const on = gm === g;
                return (
                  <button key={g ?? "cpu"} type="button" role="radio" aria-checked={on} onClick={() => setGmMode(g)} className="rounded-lg px-2 py-2 text-[12px] font-bold transition" style={{ background: on ? NAVY : "#f3f4f6", color: on ? "#fff" : "#374151" }}>
                    {g ? `I pick for ${NEW_TEAM_NAME[g]}` : "Computer picks both"}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-gray-400 mt-1.5">Changing either setting restarts the draft.</p>
          </div>

          {/* your club's result */}
          <div className="rounded-2xl px-4 py-4 mb-4 text-white" style={{ background: accent }}>
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-white p-1"><TeamLogo slug={yours.slug} size={34} /></span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">{over ? `What the ${nick(yours.name)} lost` : `${nick(yours.name)} so far`}</div>
                {lost ? (
                  <div className="text-lg font-extrabold leading-tight">
                    {NEW_TEAM_NAME[lost.team]} took {ctx.playerById.get(lost.playerId)?.n} <span className="opacity-80 font-bold">(pick {lost.n})</span>
                  </div>
                ) : (
                  <div className="text-lg font-extrabold leading-tight">{over ? "Nobody. Both new teams passed on your exposed players." : "Nobody taken yet."}</div>
                )}
              </div>
            </div>
            {prot.length > 0 && (
              <div className="text-[12px] mt-2 opacity-90">You protected: {prot.map((id) => ctx.playerById.get(id)?.n).join(", ")}</div>
            )}
          </div>

          {/* GM on the clock */}
          {clock && clock === gm && (
            <div className="rounded-2xl border-2 p-3 mb-4" style={{ borderColor: NEW_COLOR[gm] }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">You are on the clock · pick {draft.picks.length + 1}</div>
                  <div className="text-lg font-extrabold" style={{ color: NAVY }}>
                    {NEW_TEAM_NAME[gm]}: {countFor(draft, gm)} of {MAX_PICKS}
                    {countFor(draft, gm) < MIN_PICKS && <span className="text-[12px] font-bold text-gray-500"> · need {MIN_PICKS - countFor(draft, gm)} more</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  {countFor(draft, gm) >= MIN_PICKS && (
                    <button type="button" onClick={youStop} className="px-3 py-2 rounded-lg text-[12px] font-bold text-gray-700 bg-gray-100 hover:bg-gray-200">Stop at 14</button>
                  )}
                  <button type="button" onClick={finishForMe} className="px-3 py-2 rounded-lg text-[12px] font-bold text-gray-700 bg-gray-100 hover:bg-gray-200">Computer finishes</button>
                </div>
              </div>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a player or team"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-[14px] mb-2"
                aria-label="Search exposed players"
              />
              <div className="text-[11px] text-gray-500 mb-1.5">{pool.length} exposed players left, from clubs that have not lost anyone yet. Best by simulator value first.</div>
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden max-h-[440px] overflow-y-auto">
                {shownPool.map((p) => {
                  const from = ctx.playerTeam.get(p.id)!;
                  return (
                    <li key={p.id}>
                      <button type="button" onClick={() => youPick(p.id)} className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-blue-50">
                        <TeamLogo slug={from} size={24} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-bold text-gray-900 truncate">{p.n}</span>
                          <span className="block text-[11px] leading-snug text-gray-500">{teamBySlug.get(from)?.name} · {p.pos}{p.age != null ? ` · age ${p.age}` : ""} · {statLine(p)}</span>
                        </span>
                        <span className="text-[10px] font-bold text-gray-400 tabular-nums">{p.v.toFixed(1)}</span>
                        <span className="text-[11px] font-bold shrink-0" style={{ color: BRAND }}>Draft</span>
                      </button>
                    </li>
                  );
                })}
                {shownPool.length === 0 && <li className="px-3 py-3 text-[13px] text-gray-500">No exposed player matches that.</li>}
              </ul>
              {!showAll && !q && filteredPool.length > shownPool.length && (
                <button type="button" onClick={() => setShowAll(true)} className="mt-2 text-[12px] font-bold" style={{ color: BRAND }}>Show all {filteredPool.length}</button>
              )}
            </div>
          )}

          {/* finished banner */}
          {over && (
            <div className="rounded-xl bg-[#eef3ff] border border-[#cfdcff] px-4 py-3 mb-4">
              <div className="text-[13px] font-bold" style={{ color: NAVY }}>
                Draft complete: {draft.picks.length} picks. Las Vegas {countFor(draft, "LV")}, Seattle {countFor(draft, "SEA")}.
              </div>
              <div className="text-[12px] text-gray-600 mt-0.5">
                {ruleErrors.length === 0
                  ? `Rule check passed: no club lost more than one player, no protected player was taken, and each new team has ${MIN_PICKS} or ${MAX_PICKS}.`
                  : `Rule check found a problem: ${ruleErrors.join("; ")}`}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button type="button" onClick={share} className="px-4 py-2 rounded-lg text-[13px] font-bold text-white" style={{ background: BRAND }}>{copied ? "Copied!" : "Share my draft"}</button>
                <button type="button" onClick={() => { setStep("protect"); scrollTop(); }} className="px-4 py-2 rounded-lg text-[13px] font-bold text-gray-700 bg-white border border-gray-200">Change my 8</button>
                <button type="button" onClick={startOver} className="px-4 py-2 rounded-lg text-[13px] font-bold text-gray-700 bg-white border border-gray-200">Pick another team</button>
              </div>
            </div>
          )}

          {/* the two new rosters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
            {NEW_TEAMS.map((t) => {
              const mine = draft.picks.filter((p) => p.team === t);
              return (
                <div key={t} className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                  <div className="px-3 py-2 flex items-center justify-between text-white" style={{ background: NEW_COLOR[t] }}>
                    <span className="text-[15px] font-extrabold">{NEW_TEAM_NAME[t]}</span>
                    <span className="text-[12px] font-bold opacity-90 tabular-nums">{mine.length} player{mine.length === 1 ? "" : "s"}{gm === t ? " · your picks" : ""}</span>
                  </div>
                  <ul className="divide-y divide-gray-100">
                    {mine.map((p) => {
                      const pl = ctx.playerById.get(p.playerId)!;
                      return (
                        <li key={p.n} className="flex items-center gap-2 px-3 py-1.5" style={{ background: p.from === team ? "#fff7ed" : undefined }}>
                          <TeamLogo slug={p.from} size={20} />
                          <span className="text-[13px] font-bold text-gray-900 truncate flex-1">{pl.n}</span>
                          <span className="text-[11px] text-gray-500 shrink-0">{pl.pos}</span>
                        </li>
                      );
                    })}
                    {mine.length === 0 && <li className="px-3 py-2 text-[12px] text-gray-400">No picks yet</li>}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* pick by pick */}
          <h3 className="text-lg font-extrabold mb-2" style={{ color: NAVY }}>Pick by pick</h3>
          <ol className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden">
            {draft.picks.map((p) => {
              const pl = ctx.playerById.get(p.playerId)!;
              const fromTeam = teamBySlug.get(p.from);
              const yoursLost = p.from === team;
              return (
                <li key={p.n} className="flex items-center gap-2.5 px-3 py-2" style={{ background: yoursLost ? "#fff7ed" : undefined }}>
                  <span className="text-[12px] font-black tabular-nums text-gray-400 w-6 text-right shrink-0">{p.n}</span>
                  <NewBadge t={p.team} small />
                  <TeamLogo slug={p.from} size={22} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-bold text-gray-900 truncate">{pl.n}{yoursLost && <span className="ml-1.5 text-[11px] font-extrabold text-orange-700">YOUR LOSS</span>}</span>
                    <span className="block text-[11px] text-gray-500 truncate">from {fromTeam?.name} · {pl.pos}{pl.age != null ? ` · ${pl.age}` : ""}{p.by === "you" ? " · your pick" : ""}</span>
                  </span>
                  <span className="text-[10px] font-bold text-gray-400 tabular-nums shrink-0">{pl.v.toFixed(1)}</span>
                </li>
              );
            })}
            {draft.picks.length === 0 && <li className="px-3 py-3 text-[13px] text-gray-500">No picks yet. You are on the clock.</li>}
          </ol>
          {over && (
            <p className="text-[12px] text-gray-500 mt-2">
              Clubs that lost nobody: {teams.filter((t) => !draft.picks.some((p) => p.from === t.slug)).map((t) => t.name).join(", ") || "none"}.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
