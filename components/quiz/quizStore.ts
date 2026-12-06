
import { useSyncExternalStore } from "react";

// One tiny shared store for a quiz page. The questions are separate client
// islands (Mediavine ad slots sit between them in the server markup), so they
// can't share React state; they share this instead. Nothing is saved: reload
// and the quiz starts over, same as the TikTok.

export type Mark = "got" | "missed";

const marks = new Map<string, (Mark | undefined)[]>();
// The team the reader tapped on each question (tap-to-answer, 12/5).
const picks = new Map<string, (string | undefined)[]>();
const listeners = new Set<() => void>();
const EMPTY: (Mark | undefined)[] = [];

function emit() {
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function setMark(slug: string, index: number, mark: Mark | undefined) {
  const next = [...(marks.get(slug) ?? [])];
  next[index] = mark;
  marks.set(slug, next);
  emit();
}

/** Record a tapped answer and score it in one go. */
export function setPick(slug: string, index: number, pick: string | undefined, correct?: boolean) {
  const next = [...(picks.get(slug) ?? [])];
  next[index] = pick;
  picks.set(slug, next);
  setMark(slug, index, pick === undefined ? undefined : correct ? "got" : "missed");
}

const EMPTY_PICKS: (string | undefined)[] = [];

export function usePicks(slug: string): (string | undefined)[] {
  return useSyncExternalStore(
    subscribe,
    () => picks.get(slug) ?? EMPTY_PICKS,
    () => EMPTY_PICKS,
  );
}

export function useMarks(slug: string): (Mark | undefined)[] {
  return useSyncExternalStore(
    subscribe,
    () => marks.get(slug) ?? EMPTY,
    () => EMPTY,
  );
}

const noop = () => () => {};

/** False during the server render and hydration, true after: gates the JS-only buttons. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
