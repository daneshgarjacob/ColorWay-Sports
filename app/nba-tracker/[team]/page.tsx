import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/articleMeta";
import { notFound } from "next/navigation";
import WinterCalendarPage from "@/components/WinterCalendarPage";
import { winterTeamKeys, winterTeamByKey, shortDate } from "@/lib/winterTrackerIndex";

const LEAGUE = "nba" as const;

export const dynamic = "force-static";

export function generateStaticParams() {
  return winterTeamKeys(LEAGUE).map((team) => ({ team }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ team: string }>;
}): Promise<Metadata> {
  const { team } = await params;
  const entry = winterTeamByKey(LEAGUE, team);
  if (!entry) return {};
  const title = `${entry.name} 2026-27 Uniform Calendar: Every Game, Every Jersey`;
  const description = `A game-by-game ${entry.name} uniform calendar for 2026-27. All ${entry.games.length} games from ${shortDate(entry.games[0].date)}, home and road splits, and the jersey worn in each one as we log it.`;
  return {
    title,
    description,
    // The calendar also lives in the club's schedule post, the page fans search
    // for, so Google is pointed there (Jake 11/4: the two were competing).
    alternates: { canonical: `/stories/${entry.scheduleSlug}` },
    openGraph: { title, description, url: `/nba-tracker/${team}`, type: "article", images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
  };
}

export default async function Page({ params }: { params: Promise<{ team: string }> }) {
  const { team } = await params;
  if (!winterTeamByKey(LEAGUE, team)) notFound();
  return <WinterCalendarPage league={LEAGUE} teamKey={team} />;
}
