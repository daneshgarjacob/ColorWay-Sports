"use client";

import { useEffect, useRef, useState } from "react";

// One share row for the interactive pages (app/nba-expansion-vote,
// app/nba-expansion-draft): a button that opens the phone's share sheet
// (navigator.share) or, where there is none, copies the text and says
// "Copied"; plus plain "Post on X" and "Share on Facebook" links. No API
// calls, no third-party scripts: the links are ordinary new-tab URLs.
//
// `text` is the full message, already ending with `url`.

export const xIntentUrl = (text: string) => `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
export const facebookShareUrl = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;

export default function ShareLinks({
  text,
  url,
  title,
  label = "Share My Picks",
  compact = false,
}: {
  text: string;
  url: string;
  title: string;
  label?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const share = async () => {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (typeof nav.share === "function") {
      try {
        await nav.share({ title, text });
        return;
      } catch (e) {
        // The reader closed the share sheet: do nothing. Anything else falls back to copying.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const linkCls = `font-bold text-orange underline underline-offset-2 hover:no-underline ${compact ? "text-[15px]" : "text-[16px]"}`;

  return (
    <div className={`flex flex-wrap items-center ${compact ? "gap-x-4 gap-y-2" : "gap-x-5 gap-y-3"}`}>
      <button
        type="button"
        onClick={share}
        className={`inline-flex items-center rounded-full bg-orange font-extrabold text-white hover:bg-[#001a99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange ${
          compact ? "min-h-[44px] px-5 text-[16px]" : "min-h-[48px] px-6 text-[17px]"
        }`}
      >
        <span aria-live="polite">{copied ? "Copied" : label}</span>
      </button>
      <a href={xIntentUrl(text)} target="_blank" rel="noopener" className={linkCls}>
        Post on X
      </a>
      <a href={facebookShareUrl(url)} target="_blank" rel="noopener" className={linkCls}>
        Share on Facebook
      </a>
    </div>
  );
}
