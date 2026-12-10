import Link from "next/link";
import type { NextRecord } from "@/lib/scheduleExtras";

// The record line ("5-1 in the black jersey this season →") inside the
// next-game box on the NFL tracker team pages (TeamWearBox). Team schedule
// posts show the same record as a stat in the team bar (ScheduleTeamBar); the
// old "This Week" strips that lived here were retired with it (12/9).

// Club colors like Bruins gold or Lakers yellow vanish on white; those fall back to ink.
function readable(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#0b0b0f";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#0b0b0f" : hex;
}

function Arrow({ accent }: { accent: string }) {
  return (
    <span
      aria-hidden
      className="flex-shrink-0 text-base font-extrabold motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
      style={{ color: accent }}
    >
      →
    </span>
  );
}

/** The record pill's look: pale blue line, 14px bold ink, club-color arrow. */
const PILL =
  "group flex items-center justify-between gap-2 rounded-lg bg-[#f3f6ff] border border-[#d6dcf5] px-3 py-1.5 text-[14px] font-bold leading-snug text-[#0b0b0f] transition-colors hover:border-[#0025CC]";

/** Phones drop the trailing "this season" so the record fits one line; the box is about this season anyway. */
function SeasonText({ text }: { text: string }) {
  const m = /^(.*?)( this season)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <span className="hidden sm:inline">{m[2]}</span>
    </>
  );
}

/** "5-1 in the black jersey this season →", one compact line in the next-game box. */
export function RecordLine({ record, accent, className = "mt-3" }: { record: NextRecord; accent: string; className?: string }) {
  return (
    <Link
      prefetch={false}
      href={record.href}
      className={`${PILL} ${className}`}
    >
      <span className="min-w-0">
        <SeasonText text={record.text} />
      </span>
      <Arrow accent={readable(accent)} />
    </Link>
  );
}
