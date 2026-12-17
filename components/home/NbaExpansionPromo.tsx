import Link from "next/link";

// Homepage promo (12/17) for the two NBA expansion pages: the fan vote on
// names, colors and logos (/nba-expansion-vote) and the expansion draft game
// (/nba-expansion-draft). Sits beside the Daily Logo card and matches its home
// variant. Las Vegas and Seattle are reported, not approved: owners have not
// voted, so the copy never calls them confirmed.
export default function NbaExpansionPromo() {
  return (
    <div className="flex items-center gap-4 rounded-2xl p-4 border-2 border-[#0025CC] bg-white">
      <span className="relative flex-none w-[84px] h-[84px] rounded-full overflow-hidden bg-white border-[5px] border-[#0b0b0f] shadow-[0_0_0_3px_#fff,0_0_0_6px_#0025CC] flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design */}
        <img src="/logos/leagues/nba.png" alt="" width={44} height={44} loading="lazy" className="w-[44px] h-[44px] object-contain" />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[13px] font-extrabold tracking-[0.14em] uppercase text-[#0025CC]">
          NBA Expansion
        </span>
        <span className="block mt-1 font-display font-black leading-[1.1] text-[22px] text-[#0b0b0f]">
          Las Vegas And Seattle Are Reportedly Next
        </span>
        <span className="block mt-1 text-[16px] leading-snug text-[#444]">
          Name the expected new teams, or protect eight players and run the draft.
        </span>
        <span className="flex flex-wrap gap-x-5">
          <Link prefetch={false} href="/nba-expansion-vote" className="inline-flex min-h-[44px] items-center text-[16px] font-bold text-[#0025CC] hover:underline">
            Vote On Names &rarr;
          </Link>
          <Link prefetch={false} href="/nba-expansion-draft" className="inline-flex min-h-[44px] items-center text-[16px] font-bold text-[#0025CC] hover:underline">
            Draft Simulator &rarr;
          </Link>
        </span>
      </span>
    </div>
  );
}
