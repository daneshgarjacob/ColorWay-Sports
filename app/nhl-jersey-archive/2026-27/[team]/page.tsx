import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TeamArchivePage, teamArchiveMeta } from "@/components/UniformArchive";
import { archiveTeams } from "@/lib/uniformArchive";

// One NHL team's 2026-27 game-by-game jersey log. Static, one page per club.

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return archiveTeams("nhl").map((t) => ({ team: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ team: string }> }): Promise<Metadata> {
  const { team } = await params;
  const m = teamArchiveMeta("nhl", team);
  if (!m) return {};
  return {
    title: m.title,
    description: m.description,
    alternates: { canonical: m.canonical },
    openGraph: { title: m.title, description: m.description, url: m.canonical, type: "article" },
  };
}

export default async function Page({ params }: { params: Promise<{ team: string }> }) {
  const { team } = await params;
  if (!teamArchiveMeta("nhl", team)) notFound();
  return <TeamArchivePage league="nhl" slug={team} />;
}
