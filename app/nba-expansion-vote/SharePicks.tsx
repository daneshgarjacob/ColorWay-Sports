"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import ShareLinks from "@/components/ShareLinks";
import { VOTES_KEY, VOTE_EVENT, type VoteEventDetail } from "@/lib/votes/browser";
import { NBAEXP_POLLS, NBAEXP_VOTE_URL, expansionShareText, type ExpansionPicks } from "@/lib/votes/nbaExpansionShare";

// "Share My Picks" on /nba-expansion-vote. Reads this browser's stored votes
// (localStorage, written by components/FavoriteVote.tsx) and builds the
// message in lib/votes/nbaExpansionShare.ts. No request of its own.
//
// Two copies:
// - "bottom" sits after the last ballot and shows as soon as this browser has
//   any of the five votes (including from an earlier visit). It is below
//   everything a reader sees on load.
// - "top" sits under the intro and mounts only after a vote is cast in this
//   visit, so it can never push the ballots down on load. When it appears,
//   the page scrolls by its height so the ballot they just used stays put.

const IDS = new Set(NBAEXP_POLLS.map((p) => p.id));
const TITLE = "My picks for the NBA's new teams";

function subscribe(cb: () => void) {
  window.addEventListener(VOTE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(VOTE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

const snapshot = () => {
  try {
    return localStorage.getItem(VOTES_KEY) ?? "";
  } catch {
    return "";
  }
};

function usePicks(): ExpansionPicks {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  return useMemo(() => {
    const out: ExpansionPicks = {};
    try {
      const all = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      for (const [k, v] of Object.entries(all)) if (IDS.has(k) && typeof v === "string") out[k] = v;
    } catch {}
    return out;
  }, [raw]);
}

export default function SharePicks({ placement }: { placement: "top" | "bottom" }) {
  const picks = usePicks();
  const text = expansionShareText(picks);
  const [votedNow, setVotedNow] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const savedY = useRef<number | null>(null);
  const shown = useRef(false);

  useEffect(() => {
    if (placement !== "top") return;
    const on = (e: Event) => {
      const d = (e as CustomEvent<VoteEventDetail>).detail;
      if (!d?.fresh || !IDS.has(d.item)) return;
      if (shown.current) return;
      shown.current = true;
      // Hold the page still ourselves: switch off the browser's own scroll anchoring for this one change.
      savedY.current = window.scrollY;
      document.documentElement.style.overflowAnchor = "none";
      setVotedNow(true);
    };
    window.addEventListener(VOTE_EVENT, on);
    return () => window.removeEventListener(VOTE_EVENT, on);
  }, [placement]);

  const show = placement === "bottom" ? !!text : votedNow && !!text;

  useLayoutEffect(() => {
    if (placement !== "top" || !show || savedY.current === null) return;
    const y = savedY.current;
    savedY.current = null;
    const el = box.current;
    // The bar sits above every ballot, so the ballot just used moved down by its
    // height: scroll the same amount so it stays exactly where the reader's thumb is.
    if (el) window.scrollTo(0, y + el.getBoundingClientRect().height);
    requestAnimationFrame(() => {
      document.documentElement.style.overflowAnchor = "";
    });
  }, [placement, show]);

  if (!show || !text) return null;

  if (placement === "top") {
    return (
      <div ref={box} className="pt-5">
        <div className="rounded-[14px] border border-[#cfdcff] bg-[#eef3ff] px-4 py-3">
          <p className="m-0 mb-2 text-[16px] font-extrabold text-blue-dark">Send your picks to your friends</p>
          <ShareLinks text={text} url={NBAEXP_VOTE_URL} title={TITLE} compact />
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="share-picks-h" className="mt-10 rounded-[16px] border border-[#cfdcff] bg-[#eef3ff] p-5 sm:p-7">
      <h2 id="share-picks-h" className="m-0 font-display text-[26px] font-black leading-tight tracking-[-0.02em] text-blue-dark">
        Share Your Picks
      </h2>
      <p className="mt-3 mb-4 rounded-[12px] bg-white px-4 py-3 text-[16px] leading-[1.55] text-[#333]">{text}</p>
      <ShareLinks text={text} url={NBAEXP_VOTE_URL} title={TITLE} />
    </section>
  );
}
