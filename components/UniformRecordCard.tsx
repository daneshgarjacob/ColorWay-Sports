import Link from "next/link";
import type { UniformRecordCard as CardData, Tone } from "@/lib/scheduleExtras";

// "Record In Every Jersey" on NFL / NBA / NHL team schedule posts: the club's
// win-loss in each jersey it has worn this season, from the /uniform-records
// data (our own game logs). Rendered after the article text (Jake 12/2), so it
// never pushes the article or its in-content ads down.

const TONE: Record<Tone, string> = { win: "#0025CC", loss: "#b42318", even: "#0b0b0f" };

const isLight = (hex: string) => {
  const h = hex.replace("#", "");
  if (h.length !== 6) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 200;
};

export default function UniformRecordCard({ data }: { data: CardData }) {
  const noun = data.noun === "sweater" ? "Sweater" : "Jersey";
  return (
    <section
      aria-label={`${data.nickname} record in every ${data.noun}`}
      className="mb-8 rounded-2xl border border-black/10 overflow-hidden"
      style={{ fontFamily: "var(--font-sans)" }}
    >
      <div className="px-5 py-2.5 flex items-center justify-between gap-3" style={{ background: "#0b0b0f" }}>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white">Record In Every {noun}</p>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/70 whitespace-nowrap">{data.through}</p>
      </div>
      <div className="px-5 sm:px-7 py-6 bg-white">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0b0b0f] leading-tight">
          The {data.nickname} Are {data.overall}. Here Is Every {noun}.
        </h2>
        <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6">
          {data.rows.map((r) => (
            <li key={r.name} className="flex items-center gap-3 py-3 border-b border-black/[0.07]">
              <span
                aria-hidden
                className="block w-4 h-5 rounded-[4px] flex-shrink-0"
                style={{ background: r.hex, border: `1px solid ${isLight(r.hex) ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.08)"}` }}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold leading-snug text-[#0b0b0f]">{r.name}</span>
                <span className="block text-[13px] leading-snug text-[#5b6270]">
                  {r.sub ? `${r.sub} · ` : ""}
                  {r.games} {r.games === 1 ? "game" : "games"}
                </span>
              </span>
              <span
                className="font-display font-black text-[24px] leading-none tabular-nums tracking-tight whitespace-nowrap"
                style={{ color: TONE[r.tone] }}
              >
                {r.record}
              </span>
            </li>
          ))}
        </ul>
        <Link
          prefetch={false}
          href={data.href}
          className="group mt-5 inline-flex items-center gap-1.5 text-[15px] font-bold text-[#002fd9] underline underline-offset-2"
        >
          See Every Game In Every {noun}
          <span aria-hidden className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
        </Link>
      </div>
    </section>
  );
}
