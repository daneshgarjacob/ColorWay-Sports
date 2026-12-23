"use client";

import { useSyncExternalStore } from "react";

// Small Christmas touch (Jake 12/23/2026): candy-cane rule and light snow inside
// the blue header bar, a candy cane beside the wordmark, one line in the footer.
// The date is checked in the reader's browser, not on the server, so it ends on
// time even on static pages that never re-render. Everything is absolutely
// positioned, so nothing on the page moves when it appears.
// To turn it off: ENABLED = false. To remove it: delete this file and the
// <Holiday... /> tags in Header.tsx and Footer.tsx.
const ENABLED = true;
const START = "2026-12-23"; // Eastern, inclusive
const END = "2026-12-26"; // Eastern, inclusive

function isOn(): boolean {
  if (!ENABLED) return false;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  return today >= START && today <= END;
}
const subscribe = () => () => {};
const useHoliday = () => useSyncExternalStore(subscribe, isOn, () => false);

// left %, size px, fall seconds, delay seconds (negative = already falling)
const FLAKES = [
  [3, 3, 11, -2], [11, 2, 14, -9], [19, 4, 12, -6], [28, 2, 10, -1], [37, 3, 13, -11], [46, 2, 12, -4],
  [55, 4, 14, -8], [64, 2, 11, -5], [72, 3, 13, -1], [81, 2, 10, -7], [89, 4, 12, -10], [96, 2, 14, -3],
];

const CSS = `
.hol-flake{position:absolute;top:-5px;border-radius:50%;background:#fff;opacity:0;animation:hol-fall linear infinite}
@keyframes hol-fall{0%{opacity:0;transform:none}15%,75%{opacity:.55}100%{opacity:0;transform:translate(10px,76px)}}
@media (prefers-reduced-motion:reduce){.hol-flake{display:none}}
`;

/** Snow and the candy-cane rule, inside the header's blue bar and behind its content. */
export function HolidayBand() {
  if (!useHoliday()) return null;
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <style>{CSS}</style>
      {FLAKES.map(([left, size, dur, delay]) => (
        <span key={left} className="hol-flake" style={{ left: `${left}%`, width: size, height: size, animationDuration: `${dur}s`, animationDelay: `${delay}s` }} />
      ))}
      <div className="absolute inset-x-0 bottom-0 h-[5px] border-b border-[#D2202F]" style={{ background: "repeating-linear-gradient(-45deg,#fff 0 6px,#D2202F 6px 12px)" }} />
    </div>
  );
}

/** Candy cane just right of the wordmark. The parent must be position: relative. */
export function HolidayCane() {
  if (!useHoliday()) return null;
  const hook = "M7 21V8.5a4.5 4.5 0 0 1 9 0V10";
  return (
    <svg aria-hidden="true" viewBox="0 0 20 24" className="absolute left-full top-1/2 -translate-y-1/2 ml-[5px] w-[16px] h-[19px] sm:w-[20px] sm:h-[24px] rotate-[12deg] pointer-events-none" fill="none">
      <path d={hook} stroke="#D2202F" strokeWidth="5.6" strokeLinecap="round" />
      <path d={hook} stroke="#fff" strokeWidth="4.2" strokeLinecap="round" />
      <path d={hook} stroke="#D2202F" strokeWidth="4.2" strokeDasharray="2.6 3" />
    </svg>
  );
}

/** One line in the footer's empty bottom padding. The parent must be position: relative. */
export function HolidayFooterLine() {
  if (!useHoliday()) return null;
  return (
    <p className="absolute inset-x-0 bottom-[14px] m-0 text-center text-[12px] leading-none text-white/85" style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>
      Merry Christmas from ColorWay Sports
    </p>
  );
}
