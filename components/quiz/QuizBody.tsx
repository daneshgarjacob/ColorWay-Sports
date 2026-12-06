import Link from "next/link";
import MvSlot from "@/components/MvSlot";
import QuizQuestion from "@/components/quiz/QuizQuestion";
import QuizScore from "@/components/quiz/QuizScore";
import styles from "@/components/quiz/quiz.module.css";
import { endLinks, nextQuiz, QUIZ_TYPE_COPY, type Quiz } from "@/lib/quiz";

// The playable part of a quiz (server component): every question, the ad
// slots between them, and the score card with its end screen. Shared by the
// quiz pages (/quiz/[slug]) and the TikTok landing at /quiz, so both carry the
// same Mediavine spots in the same places.

// Ad slots go after these questions (between sections, server markup only).
const AD_AFTER = new Set([2, 4, 6]);

export default function QuizBody({ quiz, url }: { quiz: Quiz; url: string }) {
  const total = quiz.items.length;
  const copy = QUIZ_TYPE_COPY[quiz.type];
  const noun = copy.noun.toLowerCase();
  const next = nextQuiz(quiz.slug);
  const { story, hub } = endLinks(quiz);

  return (
    <div data-quiz={quiz.slug}>
      {quiz.items.map((item, i) => (
        <div key={item.n}>
          <QuizQuestion
            slug={quiz.slug}
            index={i}
            total={total}
            leagueName={quiz.leagueName}
            pieceSrc={item.pieceSrc}
            hint={item.hint}
            question={copy.question}
            noun={noun}
            answer={item.team}
            choices={item.choices}
          >
            <div className={styles.pair}>
              <div className={styles.mini}>
                {/* eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design */}
                <img src={item.pieceSrc} alt="" width={92} height={92} loading="lazy" />
              </div>
              <span className={styles.arrow} aria-hidden>
                →
              </span>
              <div className={styles.full}>
                {/* eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design */}
                <img src={item.logoSrc} alt={`${item.team} ${noun}`} width={220} height={220} loading="lazy" />
              </div>
            </div>
            <p className={styles.team}>{item.team}</p>
            <p className={styles.piece}>
              <strong>The piece:</strong> {item.piece}
            </p>
            <p className={styles.fact}>{item.fact}</p>
            <ul className={styles.links}>
              {item.links.map((l) => (
                <li key={l.href}>
                  <Link prefetch={false} href={l.href}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </QuizQuestion>
          {AD_AFTER.has(item.n) && item.n < total && <MvSlot className="my-6" />}
        </div>
      ))}

      <QuizScore
        slug={quiz.slug}
        total={total}
        leagueName={quiz.leagueName}
        url={url}
        noun={noun}
        next={{ href: `/quiz/${next.slug}`, title: next.title, pieceSrc: next.items[0].pieceSrc }}
        story={story}
        hub={hub}
      />
    </div>
  );
}
