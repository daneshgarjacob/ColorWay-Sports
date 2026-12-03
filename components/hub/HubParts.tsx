import Link from "next/link";
import type { ReactNode } from "react";

// Shared pieces for the hub pages (/weekend, /bowl-games, /bowl-games/<slug>):
// status pills, jersey tiles with a logo fallback, section heads. Styled to
// the site's existing cards (white, hairline border, 16-18px radius, Hanken
// display type) so the hubs read as part of the site, not a new design.

export type PillStatus = "Confirmed" | "Scheduled" | "Reported" | "Expected" | "Worn";

const PILL: Record<PillStatus, string> = {
  Confirmed: "bg-[#e5f5ea] text-[#0a7a36]",
  Worn: "bg-[#0b0b0f] text-white",
  Scheduled: "bg-[#e8ecff] text-[#0025CC]",
  Reported: "bg-[#fff3df] text-[#a35a00]",
  Expected: "bg-[#f1f2f5] text-[#4b5260]",
};

export const PILL_MEANING: Record<PillStatus, string> = {
  Confirmed: "the team posted it",
  Scheduled: "on the team's or league's own schedule",
  Reported: "reported, the team has not named the game",
  Expected: "our projection",
  Worn: "worn, checked against game photos",
};

export function StatusPill({ status, className = "" }: { status: PillStatus; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11px] font-extrabold uppercase tracking-[0.06em] leading-tight whitespace-nowrap ${PILL[status]} ${className}`}
    >
      <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

/** Small team mark: logo, or a monogram disc when we have no logo. */
export function TeamMark({ logo, mono, size = 22 }: { logo?: string; mono?: string; size?: number }) {
  if (logo)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt="" width={size} height={size} className="object-contain flex-shrink-0" style={{ width: size, height: size }} loading="lazy" />
    );
  return (
    <span
      aria-hidden="true"
      className="rounded-full bg-[#eef0f4] text-[#5b6474] font-extrabold flex items-center justify-center flex-shrink-0 tracking-tight"
      style={{ width: size, height: size, fontSize: Math.max(7, Math.round(size * 0.3)) }}
    >
      {(mono ?? "").slice(0, 4)}
    </span>
  );
}

/**
 * Jersey tile. With a photo: the product shot on white. Without one: the
 * team logo (or monogram) on a soft panel, never a made-up drawing.
 */
export function JerseyTile({
  img,
  logo,
  mono,
  alt,
  size,
  cover,
  className = "",
}: {
  img?: string;
  logo?: string;
  mono?: string;
  alt: string;
  size?: number;
  cover?: boolean;
  className?: string;
}) {
  const style = size ? { width: size, height: size } : undefined;
  return (
    <span
      className={`flex items-center justify-center overflow-hidden rounded-[10px] border border-[#e3e7ec] flex-shrink-0 aspect-square ${img ? "bg-white" : "bg-[#f7f8fa]"} ${className}`}
      style={style}
    >
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt={alt} className={`w-full h-full ${cover ? "object-cover" : "object-contain"}`} loading="lazy" decoding="async" />
      ) : logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={alt} className="w-[58%] h-[58%] object-contain" loading="lazy" decoding="async" />
      ) : (
        <span className="font-display font-black text-[20px] text-[#5b6474]">{(mono ?? "").slice(0, 4)}</span>
      )}
    </span>
  );
}

export function SectionHead({
  id,
  title,
  logo,
  more,
}: {
  id?: string;
  title: string;
  logo?: string;
  more?: { href: string; label: string };
}) {
  return (
    <div id={id} className="scroll-mt-24 flex items-center justify-between gap-3 border-b-2 border-[#0b0b0f] pb-2.5 mb-1.5">
      <h2 className="font-display font-black text-[24px] sm:text-[26px] leading-tight tracking-[-0.01em] text-[#0b0b0f] flex items-center gap-2.5 min-w-0">
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="w-7 h-7 object-contain flex-shrink-0" />
        )}
        <span>{title}</span>
      </h2>
      {more && (
        <Link prefetch={false} href={more.href} className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-[#0025CC] whitespace-nowrap hover:underline">
          {more.label} <span aria-hidden="true">&rarr;</span>
        </Link>
      )}
    </div>
  );
}

export function SectionNote({ children }: { children: ReactNode }) {
  return <p className="text-[16px] leading-relaxed text-[#5b6474] mt-2.5 mb-1 max-w-[760px] [&_a]:text-[#0025CC] [&_a]:underline [&_a]:underline-offset-[3px]">{children}</p>;
}

export function DayLabel({ children }: { children: ReactNode }) {
  return <div className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-steel mt-6 mb-2">{children}</div>;
}

export function Legend({ items }: { items: PillStatus[] }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-[#5b6474]">
      <span className="w-full font-bold text-[#0b0b0f]">What The Labels Mean</span>
      {items.map((s) => (
        <span key={s} className="inline-flex items-center gap-2">
          <StatusPill status={s} />
          <span>{PILL_MEANING[s]}</span>
        </span>
      ))}
    </div>
  );
}
