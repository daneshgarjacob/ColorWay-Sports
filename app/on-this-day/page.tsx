import type { Metadata } from "next";
import DayView from "./DayView";
import { revalidatePageWithin } from "@/lib/gameDayTitle";
import { secsToEtMidnight } from "@/lib/jerseyOfTheDay";
import { OTD_PATH, otdDescription, otdTitle, otdToday } from "@/lib/onThisDay";

// On This Day In Uniforms, today's page (draft 12/7; not linked from the
// homepage or nav until the owner signs off). Static, re-rendered just after
// each Eastern midnight the same way /jersey-of-the-day turns over.

export async function generateMetadata(): Promise<Metadata> {
  const mmdd = otdToday();
  const title = otdTitle(mmdd);
  const description = otdDescription(mmdd);
  return {
    title,
    description,
    alternates: { canonical: OTD_PATH },
    openGraph: { title, description, url: OTD_PATH, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function OnThisDayToday() {
  await revalidatePageWithin(secsToEtMidnight());
  return <DayView mmdd={otdToday()} isToday />;
}
