import type { Metadata } from "next";
import { LeagueArchivePage, leagueArchiveMeta } from "@/components/UniformArchive";

// NBA game-by-game uniform archive, 2026-27. Static, rebuilt from the records
// files the nightly pass writes (see lib/uniformArchive.ts).

export const dynamic = "force-static";

export function generateMetadata(): Metadata {
  const m = leagueArchiveMeta("nba");
  return {
    title: m.title,
    description: m.description,
    alternates: { canonical: m.canonical },
    openGraph: { title: m.title, description: m.description, url: m.canonical, type: "website" },
  };
}

export default function Page() {
  return <LeagueArchivePage league="nba" />;
}
