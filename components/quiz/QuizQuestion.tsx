"use client";

import type { ReactNode } from "react";
import styles from "./quiz.module.css";
import { setPick, useHydrated, useMarks, usePicks } from "./quizStore";

// One quiz question. Tap-to-answer (12/5, the TikTok landing): four team
// buttons, instant right or wrong, then the answer (the full logo, what the
// piece was, a fact and team links, passed in as server-rendered children).
//
// Server render and JavaScript off: no buttons, just the piece and a native
// <details> holding the answer, so the quiz still works and search engines
// still see every answer. The questions are separate client islands (ad slots
// sit between them in the server markup); they share quizStore for the score.

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
}

export default function QuizQuestion({
  slug,
  index,
  total,
  leagueName,
  pieceSrc,
  hint,
  question = "Whose Logo Is This?",
  noun = "logo",
  answer,
  choices,
  children,
}: {
  slug: string;
  index: number;
  total: number;
  leagueName: string;
  pieceSrc: string;
  hint?: string;
  /** Heading, by quiz type ("Whose Jersey Is This?"). */
  question?: string;
  /** Lower-case thing the piece is cut from, for the alt text. */
  noun?: string;
  /** The right team. */
  answer: string;
  /** Four teams to tap, the right one among them. */
  choices: string[];
  children: ReactNode;
}) {
  const hydrated = useHydrated();
  const mark = useMarks(slug)[index];
  const pick = usePicks(slug)[index];
  const n = index + 1;
  const last = n === total;
  const picked = pick !== undefined;

  const lensState = !picked ? "" : mark === "got" ? styles.lensGot : styles.lensMissed;

  return (
    <section id={`q${n}`} className={styles.question} aria-labelledby={`q${n}-title`}>
      <div className={styles.qTop}>
        <p className={styles.qNum} style={{ margin: 0 }}>
          <b>{n}</b>/{total}
        </p>
        {mark && (
          <span key={mark} className={`${styles.qBadge} ${mark === "got" ? styles.qBadgeGot : styles.qBadgeMissed}`}>
            {mark === "got" ? "Correct" : "Missed"}
          </span>
        )}
      </div>
      <h2 id={`q${n}-title`} className={styles.qTitle}>
        {question}
      </h2>

      <div className={`${styles.lens} ${lensState}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- public/ is served raw by design (AGENTS.md) */}
        <img
          src={pieceSrc}
          alt={`Question ${n}: a tiny piece of an ${leagueName} team ${noun}`}
          width={320}
          height={320}
          loading={n <= 2 ? "eager" : "lazy"}
          decoding="async"
        />
      </div>
      {hint && <p className={styles.hint}>{hint}</p>}

      {hydrated ? (
        <>
          <div className={styles.choices} role="group" aria-label={`Answers for question ${n}`}>
            {choices.map((c) => {
              const isAnswer = c === answer;
              const state = !picked
                ? ""
                : isAnswer
                  ? styles.choiceRight
                  : c === pick
                    ? styles.choiceWrong
                    : styles.choiceDim;
              return (
                <button
                  key={c}
                  type="button"
                  className={`${styles.choice} ${state}`}
                  disabled={picked}
                  aria-pressed={c === pick}
                  onClick={() => setPick(slug, index, c, isAnswer)}
                >
                  <span>{c}</span>
                  {picked && (isAnswer || c === pick) && (
                    <span className={styles.choiceIcon} aria-hidden>
                      {isAnswer ? "✓" : "✕"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className={styles.verdictLine} aria-live="polite">
            {!picked ? "" : mark === "got" ? "Correct. Nice eye." : `Not quite. It's the ${answer}.`}
          </p>

          {picked && (
            <div className={styles.answer}>
              {children}
              <button
                type="button"
                className={styles.nextBtn}
                onClick={() => scrollToId(last ? "score" : `q${n + 1}`)}
              >
                {last ? "See Your Score" : `Next: Question ${n + 1}`}
                <span aria-hidden> ↓</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <details className={styles.details}>
          <summary className={styles.summary}>Show The Answer</summary>
          <div className={styles.answer}>{children}</div>
          <a className={styles.next} href={last ? "#score" : `#q${n + 1}`}>
            {last ? "See Your Score ↓" : `Next: Question ${n + 1} ↓`}
          </a>
        </details>
      )}
    </section>
  );
}
