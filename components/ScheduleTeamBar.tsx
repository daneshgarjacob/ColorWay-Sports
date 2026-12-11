import Link from "next/link";
import type { ReactNode } from "react";
import { ARTICLE_ROW, ARTICLE_COL } from "@/lib/articleColumn";
import TeamHubLink from "@/components/TeamHubLink";
import type { NextRecord } from "@/lib/scheduleExtras";
import type { WearAnswer } from "@/lib/teamWearAnswers";

// The team bar on team schedule posts (Jake picked direction A, 12/9). One
// module between the byline and the article, in place of the old stack (hub
// pill, record pill, this-week pill, signup card, "Track the ..." card, and on
// NFL / NBA / college the "what are they wearing" box): the next game with its
// jersey as the headline fact, the record in that jersey as a stat, the two
// games after it, quiet text links, a one-line signup, and the rest of the
// quick answers in a fold. Every slot hides when its data is missing.

export interface BarGame {
  /** "Thu, Dec 10" / "Week 15" / "Tonight" */
  when: string;
  /** "vs Blackhawks" */
  opp: string;
  uniform: string;
  img?: string;
  imgAlt?: string;
  /** Status line exactly as the old blocks worded it; omitted when they showed none. */
  status?: string;
  confirmed?: boolean;
}

export interface TeamBarData {
  team: { name: string; nickname: string; logo?: string };
  /** The bar's heading: the page's main question where there is one. */
  heading: string;
  hubs: { id: string; label: string; logo: string }[];
  next?: BarGame | null;
  /** Plain-text answer to the heading, shown in full under the next game. */
  answer?: string | null;
  /** One-sentence answer shown first, right under the heading (NFL, 12/11):
   *  server-rendered plain text so it can be a search snippet. */
  lead?: string | null;
  /** NBA: the opponent's jersey and our matchup grade. */
  /** `uniform` is the whole phrase after "in": "the Association Edition (White)", "white". */
  opponent?: { name: string; href?: string; uniform: string; grade?: string | null } | null;
  following?: BarGame[];
  /** Last game. Short form sits in the heading row; with no next game it becomes the main row. */
  last?: { short?: string; eyebrow: string; sentence: string; detail?: string } | null;
  record?: NextRecord | null;
  links: { href: string; label: string }[];
  signup?: ReactNode;
  /** The remaining quick answers (the FAQ schema's visible half). */
  answers?: WearAnswer[];
}

function Jersey({ src, size, alt }: { src?: string; size: number; alt: string }) {
  if (!src) return null;
  return (
    // Product shots sit on white; multiply drops the white box on the page tint.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      decoding="async"
      className="shrink-0 object-contain mix-blend-multiply"
      style={{ width: size, height: size }}
    />
  );
}

/** "1-1-1 in the navy Remix sweater this season" -> "1-1-1" + the rest. */
function splitRecord(r: NextRecord): { stat: string; caption: string } {
  const m = /^(\d+-\d+(?:-\d+)?)\s+(.*)$/.exec(r.text);
  return m ? { stat: m[1], caption: m[2] } : { stat: "", caption: r.text };
}

function statusColor(g: BarGame) {
  return g.confirmed ? "#0025CC" : "#5b6270";
}

const FOCUS = "rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0025CC]";

/** Hub + team links, plain text in one wrapping row. Also used alone on non-schedule stories. */
export function TeamLinksRow({
  hubs,
  links,
  record,
  className = "",
  label,
  hubLogos = true,
}: {
  hubs: TeamBarData["hubs"];
  links: TeamBarData["links"];
  record?: NextRecord | null;
  className?: string;
  label: string;
  /** Off where the team logo already sits right beside the row. */
  hubLogos?: boolean;
}) {
  const list = links.filter((l, i, all) => l.href !== record?.href && all.findIndex((x) => x.href === l.href) === i);
  if (hubs.length === 0 && list.length === 0) return null;
  return (
    <nav aria-label={label} className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[15px] font-semibold leading-snug ${className}`}>
      {hubs.map((h) => (
        <TeamHubLink
          key={h.id}
          teamId={h.id}
          placement="story"
          className={`inline-flex items-center gap-1.5 font-extrabold text-black no-underline hover:text-[#0025CC] ${FOCUS}`}
        >
          {hubLogos && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={h.logo} alt="" width={20} height={20} className="h-5 w-5 object-contain" />
          )}
          {h.label}
        </TeamHubLink>
      ))}
      {list.map((l) => (
        <Link
          key={l.href}
          prefetch={false}
          href={l.href}
          className={`text-[#0025CC] no-underline underline-offset-[3px] hover:underline ${FOCUS}`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

export default function ScheduleTeamBar({ data }: { data: TeamBarData }) {
  const { next, last, opponent } = data;
  const following = data.following ?? [];
  const rec = next && data.record ? splitRecord(data.record) : null;
  const lastIsMain = !next && last;
  // Offseason, season over, or a league with no game data: the bar is one row
  // (team, its links) plus the signup.
  const sparse = !next && !last && following.length === 0;
  const linksLabel = `More for ${data.team.name} fans`;

  return (
    <section aria-label={data.heading} className={`${ARTICLE_ROW} pt-7`}>
      <div className={ARTICLE_COL}>
        <div className="border-t-[3px] border-[#0b0b0f]">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 py-2.5 border-b border-black/10">
            <h2 className="m-0 flex items-center gap-2 text-[17px] sm:text-[18px] font-extrabold leading-snug text-[#0b0b0f] capitalize">
              {data.team.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.team.logo} alt="" width={24} height={24} className="h-6 w-6 shrink-0 object-contain" />
              )}
              {data.heading}
            </h2>
            {sparse && <TeamLinksRow hubs={data.hubs} links={data.links} label={linksLabel} hubLogos={false} />}
            {next && last?.short && (
              <span className="text-[14px] text-black/60">
                <span className="font-bold text-black/80">Last:</span> {last.short}
              </span>
            )}
          </div>

          {data.lead && (
            <p className="m-0 pt-3 text-[16px] sm:text-[17px] font-semibold leading-snug text-[#0b0b0f]">{data.lead}</p>
          )}

          {next && (
            <div className="flex items-center gap-4 sm:gap-6 py-4">
              <Jersey src={next.img} size={104} alt={next.imgAlt ?? `${data.team.name} ${next.uniform}`} />
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[14px] font-semibold text-black/60">
                  {next.when} · {next.opp}
                </p>
                <p className="m-0 mt-0.5 font-display text-[26px] sm:text-[32px] font-extrabold leading-[1.1] text-[#0b0b0f]">
                  {next.uniform}
                </p>
                {next.status && (
                  <p className="m-0 mt-1 text-[13px] font-semibold" style={{ color: statusColor(next) }}>
                    {next.status}
                  </p>
                )}
              </div>
              {rec?.stat && (
                <Link
                  prefetch={false}
                  href={data.record!.href}
                  className={`group hidden sm:block shrink-0 border-l border-black/10 pl-6 text-right no-underline ${FOCUS}`}
                >
                  <span className="block font-display text-[34px] font-extrabold leading-none text-[#0b0b0f] tabular-nums">{rec.stat}</span>
                  <span className="mt-1 block max-w-[180px] text-[12.5px] font-semibold leading-snug text-black/60 group-hover:text-[#0025CC]">
                    {rec.caption}
                  </span>
                </Link>
              )}
            </div>
          )}
          {next && data.record && (
            <Link
              prefetch={false}
              href={data.record.href}
              className={`${rec?.stat ? "sm:hidden " : ""}-mt-1 mb-3 block text-[14px] text-black/70 no-underline hover:text-[#0025CC] ${FOCUS}`}
            >
              {rec?.stat ? (
                <>
                  <span className="font-extrabold text-[#0b0b0f] tabular-nums">{rec.stat}</span> {rec.caption}
                </>
              ) : (
                data.record.text
              )}
            </Link>
          )}

          {lastIsMain && (
            <div className="py-4">
              <p className="m-0 text-[13px] font-bold uppercase tracking-[0.12em] text-black/50">{last.eyebrow}</p>
              <p className="m-0 mt-1 text-[18px] sm:text-[20px] font-extrabold leading-snug text-[#0b0b0f]">{last.sentence}</p>
              {last.detail && <p className="m-0 mt-1 text-[14px] text-black/60">{last.detail}</p>}
            </div>
          )}

          {opponent && (
            <p className="m-0 -mt-1 mb-3 text-[15px] leading-snug text-black/75">
              <span className="font-bold text-[#0b0b0f]">Opponent:</span>{" "}
              {opponent.href ? (
                <Link prefetch={false} href={opponent.href} className={`font-semibold text-[#0025CC] no-underline hover:underline ${FOCUS}`}>
                  {opponent.name}
                </Link>
              ) : (
                opponent.name
              )}{" "}
              in {opponent.uniform}
              {opponent.grade && (
                <>
                  {" · "}
                  <span className="font-bold text-[#0b0b0f]">Matchup grade:</span> {opponent.grade}
                </>
              )}
            </p>
          )}

          {data.answer && <p className="m-0 mb-4 text-[15px] leading-relaxed text-black/70">{data.answer}</p>}

          {following.length > 0 && (
            <ul className="m-0 grid list-none grid-cols-1 p-0 sm:grid-cols-2 border-t border-black/10">
              {following.map((g, i) => (
                <li
                  key={g.when + g.opp}
                  className={`m-0 flex items-center gap-3 py-3 ${i > 0 ? "border-t sm:border-t-0 sm:border-l border-black/10 sm:pl-5" : ""}`}
                >
                  <Jersey src={g.img} size={48} alt={g.imgAlt ?? `${data.team.name} ${g.uniform}`} />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-black/55">
                      {g.when} · {g.opp}
                    </span>
                    <span className="block text-[16px] font-extrabold leading-snug text-[#0b0b0f]">
                      {g.uniform}
                      {g.status && (
                        <span className="ml-2 text-[12.5px] font-semibold" style={{ color: statusColor(g) }}>
                          {g.status}
                        </span>
                      )}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {!sparse && (
            <div className="border-t border-black/10 pt-3">
              <TeamLinksRow hubs={data.hubs} links={data.links} record={next ? data.record : null} label={linksLabel} />
            </div>
          )}
          {data.signup && <div className={sparse ? "pt-4" : "mt-4 border-t border-black/10 pt-4"}>{data.signup}</div>}

          {data.answers && data.answers.length > 0 && (
            <details className="group mt-4 border-t border-black/10 pt-3">
              <summary className={`cursor-pointer text-[14px] font-semibold text-black/60 hover:text-black ${FOCUS}`}>
                More quick answers about what the {data.team.nickname} wear
              </summary>
              <dl className="mt-3 space-y-3">
                {data.answers.map(({ q, a }) => (
                  <div key={q}>
                    <dt className="text-[14px] font-extrabold text-[#0b0b0f] capitalize">{q}</dt>
                    <dd className="m-0 mt-0.5 text-[14px] leading-relaxed text-black/70">{a}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
        </div>
      </div>
    </section>
  );
}
