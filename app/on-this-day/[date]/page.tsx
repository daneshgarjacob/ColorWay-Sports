import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DayView from "../DayView";
import { OTD_PATH, otdDates, otdDescription, otdFromSlug, otdSlug, otdTitle } from "@/lib/onThisDay";

// /on-this-day/december-7 etc. One static page per date that has entries;
// any other date 404s until it is stocked (scripts/on-this-day-check.mjs).

export const dynamicParams = false;

export function generateStaticParams() {
  return otdDates().map((mmdd) => ({ date: otdSlug(mmdd) }));
}

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }): Promise<Metadata> {
  const { date } = await params;
  const mmdd = otdFromSlug(date);
  if (!mmdd) return {};
  const title = otdTitle(mmdd);
  const description = otdDescription(mmdd);
  const path = `${OTD_PATH}/${otdSlug(mmdd)}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function OnThisDayDate({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const mmdd = otdFromSlug(date);
  if (!mmdd || !otdDates().includes(mmdd)) notFound();
  return <DayView mmdd={mmdd} isToday={false} />;
}
