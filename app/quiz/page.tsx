import type { Metadata } from "next";
import { SHARE_IMAGE } from "@/lib/articleMeta";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MvSlot from "@/components/MvSlot";
import QuizBody from "@/components/quiz/QuizBody";
import {
  FEATURED_QUIZZES,
  getAllQuizzes,
  getQuiz,
  LANDING_QUIZ,
  QUIZ_GROUPS,
  QUIZ_TYPE_COPY,
  QUIZ_TYPE_ORDER,
  TIKTOK_STORY_SLUGS,
} from "@/lib/quiz";
import { getAllPosts } from "@/lib/posts";
import { srcSetFor } from "@/lib/imageVariants";
import DailyLogoCard from "@/components/quiz/daily/DailyLogoCard";
import { DAILY_EPOCH, dailyKeys } from "@/lib/dailyLogo";

const CANONICAL = "https://www.colorwaysports.com/quiz";
const TITLE = "Logo And Jersey Quizzes: Name The Team From A Tiny Piece";
const DESC =
  "Hard sports logo and jersey quizzes for the NFL, NBA, NHL, MLB and college football, plus a new Daily Logo every day. Eight tiny pieces per quiz: guess the team, reveal the answer, keep score and share your result.";

export const metadata: Metadata = {
  title: `${TITLE} | ColorWay Sports`,
  description: DESC,
  alternates: { canonical: CANONICAL },
  openGraph: { title: TITLE, description: DESC, url: CANONICAL, type: "website", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: [SHARE_IMAGE] },
};

// Short card titles for the "Stories Behind The TikToks" row (the full post
// titles run three lines on a phone).
const TIKTOK_STORY_LABELS: Record<string, string> = {
  "eagles-kelly-green-games-2026": "Eagles Kelly Green: Every 2026 Date",
  "why-do-the-lions-wear-1934-throwbacks-on-thanksgiving": "Why The Lions Wear 1934 Throwbacks On Thanksgiving",
  "what-is-the-nfl-rivalries-uniform-program": "What The NFL Rivalries Uniforms Are",
  "why-notre-dame-helmets-are-real-gold": "Why Notre Dame Helmets Are Painted With Real Gold",
  "why-bears-wear-gsh-on-sleeves": "Why The Bears Wear GSH On Their Sleeves",
  "why-yankees-have-no-names-on-jerseys": "Why The Yankees Have No Names On Their Jerseys",
};

export default function QuizHub() {
  const quizzes = getAllQuizzes();
  // TikTok landing (12/5): captions send people here, so the page opens on a
  // quiz they can play right away, with the other TikTok quizzes one tap away.
  const landing = getQuiz(LANDING_QUIZ) ?? quizzes[0];
  const featured = FEATURED_QUIZZES.map((f) => ({ ...f, quiz: getQuiz(f.slug) })).filter(
    (f): f is typeof f & { quiz: NonNullable<typeof f.quiz> } => Boolean(f.quiz),
  );
  const posts = getAllPosts();
  const tiktokStories = TIKTOK_STORY_SLUGS.map((slug) => posts.find((p) => p.slug === slug)).filter(
    (p): p is NonNullable<typeof p> => Boolean(p),
  );
  // Sections: Logo Quizzes (one group per league), then Jersey Quizzes, then
  // Old Logo Quizzes, each also split by league. Empty groups drop out.
  const groups = QUIZ_TYPE_ORDER.flatMap((type) =>
    QUIZ_GROUPS.map((g) => ({
      type,
      title: `${g.title} ${QUIZ_TYPE_COPY[type].noun} Quizzes`,
      quizzes: quizzes.filter((q) => q.type === type && g.leagueNames.includes(q.leagueName)),
    })),
  )
    .filter((g) => g.quizzes.length > 0)
    // The type heading goes on the first group of each type that survived.
    .map((g, i, all) => ({ ...g, typeTitle: i === 0 || all[i - 1].type !== g.type ? QUIZ_TYPE_COPY[g.type].hubTitle : undefined }));

  return (
    <>
      <Header />
      <main className="bg-white pb-20">
        <div className="max-w-[760px] mx-auto px-5">
          <header className="pt-6 pb-5">
            <p className="m-0 font-display text-[13px] font-extrabold tracking-[0.16em] uppercase text-orange">
              From TikTok · @colorway.sports
            </p>
            <h1 className="mt-2 mb-0 font-display font-black text-[32px] sm:text-[50px] leading-[1.04] tracking-[-0.03em] text-blue-dark">
              Saw The Quiz On TikTok? Play It Here.
            </h1>
            <p className="mt-3 mb-0 text-[19px] leading-[1.5] text-[#333]">
              Tap the team. Instant answers, score at the end.
            </p>
          </header>

          {/* The TikTok quizzes, one tap apart. The one on this page is marked. */}
          <nav aria-label="Pick a quiz" className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {featured.map((f) => {
              const here = f.quiz.slug === landing.slug;
              return (
                <Link
                  key={f.slug}
                  prefetch={false}
                  href={here ? "#q1" : `/quiz/${f.slug}`}
                  aria-current={here ? "true" : undefined}
                  className={`group flex items-center gap-2.5 min-h-[60px] rounded-2xl border-2 px-2.5 py-2 no-underline transition-colors ${
                    here ? "border-orange bg-[#f1f4ff]" : "border-blue-dark hover:bg-[#f1f4ff]"
                  }`}
                >
                  <span className="relative flex-none w-[42px] h-[42px] rounded-full overflow-hidden bg-white border-[3px] border-blue-dark transition-transform group-hover:scale-105">
                    {/* eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design */}
                    <img src={f.quiz.items[0].pieceSrc} alt="" width={42} height={42} className="w-full h-full block" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display font-black text-[17px] leading-[1.1] text-blue-dark">{f.short}</span>
                    <span className="block text-[13px] font-extrabold uppercase tracking-[0.08em] text-orange">
                      {here ? "Here ↓" : "Play"}
                    </span>
                  </span>
                </Link>
              );
            })}
          </nav>

          <section className="mt-4" aria-labelledby="landing-quiz-title">
            {/* The picker above already says which quiz this is; the heading is for screen readers. */}
            <h2 id="landing-quiz-title" className="sr-only">
              {landing.title}
            </h2>
            <QuizBody quiz={landing} url={`https://www.colorwaysports.com/quiz/${landing.slug}`} />
          </section>

          {tiktokStories.length > 0 && (
            <section className="mt-14" aria-labelledby="tiktok-stories">
              <p className="m-0 mb-2 font-display text-[14px] font-extrabold tracking-[0.16em] uppercase text-orange">
                Watched The Explainer?
              </p>
              <h2 id="tiktok-stories" className="m-0 mb-4 font-display font-black text-[30px] tracking-[-0.02em] text-blue-dark">
                Stories Behind The TikToks
              </h2>
              <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2">
                {tiktokStories.map((p) => (
                  <li key={p.slug}>
                    <Link
                      prefetch={false}
                      href={p.href ?? `/stories/${p.slug}`}
                      className="group flex items-center gap-4 h-full rounded-2xl border border-border p-3 no-underline hover:border-blue-dark transition-colors"
                    >
                      <span
                        className="relative flex-none w-[76px] h-[76px] rounded-xl overflow-hidden flex items-center justify-center"
                        style={{ background: p.gradient }}
                      >
                        {p.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design
                          <img
                            src={p.coverImage}
                            srcSet={srcSetFor(p.coverImage)}
                            sizes="76px"
                            alt=""
                            width={76}
                            height={76}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : p.logoSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design
                          <img src={p.logoSrc} alt="" width={44} height={44} loading="lazy" className="w-11 h-11 object-contain" />
                        ) : null}
                      </span>
                      <span className="min-w-0 font-display font-black text-[18px] leading-[1.2] text-blue-dark group-hover:text-orange transition-colors">
                        {TIKTOK_STORY_LABELS[p.slug] ?? p.title}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <header className="pt-16 pb-6">
            <p className="m-0 font-display text-[14px] font-extrabold tracking-[0.16em] uppercase text-orange">
              Play · Hard Mode
            </p>
            <h2 className="mt-3 mb-0 font-display font-black text-[34px] sm:text-[44px] leading-[1.04] tracking-[-0.03em] text-blue-dark">
              Every Logo And Jersey Quiz
            </h2>
            <p className="mt-4 mb-0 text-[19px] leading-[1.6] text-[#333]">
              Name the team from a tiny piece of its logo or its jersey. Each quiz is eight pieces, chosen to stay away
              from the obvious part while keeping one real detail you can recognize. Plus a new Daily Logo every day.
            </p>
          </header>

          {/* Daily Logo (11/16): the once-a-day game sits above every quiz. */}
          <section className="mb-12">
            <DailyLogoCard epoch={DAILY_EPOCH} keys={dailyKeys()} variant="hub" />
          </section>

          {groups.map((g, gi) => (
            <section key={g.title} className={gi === 0 ? "" : g.typeTitle ? "mt-16" : "mt-12"}>
              {g.typeTitle && (
                <p className="m-0 mb-2 font-display text-[14px] font-extrabold tracking-[0.16em] uppercase text-orange">
                  {g.typeTitle}
                </p>
              )}
              <h2 className="m-0 mb-4 font-display font-black text-[30px] tracking-[-0.02em] text-blue-dark">
                {g.title}
              </h2>
              <ul className="m-0 p-0 list-none grid gap-4 sm:grid-cols-2">
                {g.quizzes.map((q) => (
                  <li key={q.slug}>
                    <Link
                      prefetch={false}
                      href={`/quiz/${q.slug}`}
                      className="group flex items-center gap-4 h-full rounded-2xl border-2 border-blue-dark p-4 no-underline hover:bg-[#f1f4ff] transition-colors"
                    >
                      <span className="relative flex-none w-[92px] h-[92px] rounded-full overflow-hidden bg-white border-[5px] border-blue-dark shadow-[0_0_0_3px_#fff,0_0_0_6px_#0025CC] transition-transform group-hover:scale-105">
                        {/* eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design */}
                        <img src={q.items[0].pieceSrc} alt="" width={92} height={92} loading={gi < 2 ? undefined : "lazy"} className="w-full h-full block" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          {q.leagueLogo && (
                            // eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design
                            <img src={q.leagueLogo} alt="" width={22} height={22} className="w-[22px] h-[22px] object-contain" />
                          )}
                          <span className="font-display text-[13px] font-extrabold tracking-[0.14em] uppercase text-orange">
                            {q.leagueName} · 8 Pieces
                          </span>
                        </span>
                        <span className="block mt-1 font-display font-black text-[24px] leading-[1.1] text-blue-dark">{q.title}</span>
                        <span className="block mt-1 text-[16px] font-bold text-orange">Play Now →</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {gi === 1 && groups.length > 2 && <MvSlot className="mt-10" />}
            </section>
          ))}

          <MvSlot className="my-10" />

          <section>
            <h2 className="font-display font-black text-[28px] tracking-[-0.02em] text-blue-dark m-0">How The Logo Quizzes Work</h2>
            <p className="mt-3 mb-0 text-[18px] leading-[1.6] text-[#333]">
              Every quiz shows one piece at a time. Tap the team you think it is and you find out right away, with the
              full logo and what the piece was. Your score adds up at the bottom of the page, with a line you can copy
              and send, and the next quiz is one tap away. Each answer also links to that team&apos;s uniform schedule and stories.
            </p>
            <p className="mt-4 mb-0 text-[18px] leading-[1.6] text-[#333]">
              We post logo quizzes on TikTok too, at @colorway.sports. Want the stories behind the logos? Start
              with{" "}
              <Link prefetch={false} href="/stories/how-every-nfl-team-got-its-colors" className="font-bold text-orange">
                how every NFL team got its colors
              </Link>{" "}
              or{" "}
              <Link prefetch={false} href="/stories/hidden-details-sports-logos" className="font-bold text-orange">
                the hidden details in sports logos
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
