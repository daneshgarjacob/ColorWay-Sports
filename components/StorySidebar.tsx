import Link from "next/link";
import InlineNewsletter from "@/components/InlineNewsletter";
import { leagueColor } from "@/lib/leagueColors";
import { srcSetFor } from "@/lib/imageVariants";
import type { PostMeta } from "@/lib/posts";

interface StorySidebarProps {
  posts: PostMeta[];
  /** Newsletter form label for beehiiv ("sidebar" on stories, "tracker-sidebar" on tracker pages). */
  placement?: string;
  /** Team slug on team schedule posts, so the rail signup is tagged like the in-article one. */
  team?: string;
}

// Desktop-only right rail beside the article body.
//
// Two jobs. First, revenue: the article template was a single 720px column,
// which meant Mediavine had no sidebar to place its two desktop sidebar units
// in (their health check flagged "Sticky Sidebar Ads"), and desktop is the
// highest-RPM device we have. Mediavine needs the rail to be at least 300px
// wide and to sit beside the content on every viewport wider than 1023px; the
// id/classes below are the ones its script looks for on a sidebar. Second,
// page depth: related stories in the reader's eyeline, not buried under the
// byline.
//
// Mediavine puts its first sidebar ad (sidebar_atf) right after the first
// block in this rail, and wants it just below the first screen. Until 12/3
// that block was two full story cards, about 1,150px tall, so the first ad
// sat ~1,800px down the page and the top of the rail was links only (Jake
// 12/3: "there should be ads coming down along the sides"). The list below
// is deliberately small, about 330px, so the ad lands right under the fold
// on a 900-1080px tall window and the sticky units start sooner. Keep it
// short: a taller first block pushes every sidebar ad down with it.
export default function StorySidebar({ posts, placement = "sidebar", team }: StorySidebarProps) {
  const picks = (posts || []).slice(0, 3);
  return (
    <aside
      id="sidebar"
      className="sidebar widget-area hidden lg:block w-[300px] shrink-0"
      aria-label="More stories"
    >
      {picks.length > 0 && (
        <section className="mb-8">
          <p
            className="text-[10px] uppercase tracking-[0.22em] font-bold text-[#0025CC] mb-3"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Keep Reading
          </p>
          <ul className="flex flex-col">
            {picks.map((p, i) => (
              <li key={p.slug} className={i > 0 ? "border-t border-black/5 pt-3 mt-3" : undefined}>
                <Link prefetch={false} href={`/stories/${p.slug}`} className="group flex gap-3 items-start">
                  <span
                    className="relative w-[104px] h-[70px] shrink-0 rounded-lg overflow-hidden flex items-center justify-center"
                    style={{ background: p.coverImage && p.coverImageFit !== "contain" ? "#eef0f4" : p.gradient }}
                  >
                    {p.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.coverImage}
                        srcSet={srcSetFor(p.coverImage)}
                        sizes="104px"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-full ${p.coverImageFit === "contain" ? "object-contain" : "object-cover"}`}
                        style={p.coverImagePosition ? { objectPosition: p.coverImagePosition } : undefined}
                      />
                    ) : p.logoSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.logoSrc} alt="" className="h-[40px] w-auto object-contain drop-shadow" />
                    ) : null}
                  </span>
                  <span className="min-w-0">
                    <span
                      className="block text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: leagueColor(p.category) }}
                    >
                      {p.category}
                    </span>
                    <span className="mt-1 text-[15px] font-bold leading-snug text-blue-dark line-clamp-3 group-hover:text-orange transition-colors">
                      {p.title}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <InlineNewsletter stacked placement={placement} team={team} />
    </aside>
  );
}
