// Pure Grammar Foundations rules: gates, mastery, spaced review, placement and the combined rank.
import { addDays } from "../dates.ts";
import { GATE, MAX_STAGE } from "./meta.ts";
import type { TopicRow } from "./repo.ts";

export const REVIEW_DAYS = [1, 3, 7, 14, 30] as const;
export const MASTERY_PASSES = 3;
export const STUCK_AFTER = 2; // missed attempts at one drill level before the lesson comes back and the teacher hears
export const PLACEMENT = { size: 4, pass: 3, start: 2 } as const;
export const CHALLENGE = { size: 20, current: 14, pass: 0.8 } as const;
export const CHECKPOINT = { size: 10, pass: 7, window: 14 } as const;
export const XP_F = { correct: 2, gate: 5, story: 10, mastered: 20, review: 3, challenge: 60, checkpoint: 20, cap: 150, fastMs: 2000 } as const;

const due = (today: string, box: number) => addDays(today, REVIEW_DAYS[Math.min(Math.max(box, 1), 5) - 1]!);

/** A drill level attempt of GATE.size items. */
export function gateStep(t: TopicRow, level: number, correct: number, today: string): { row: TopicRow; passed: boolean; stuck: boolean } {
  const row = { ...t, updated: today, started: t.started ?? today };
  if (row.state === "new") row.state = "learning";
  if (level !== row.gate_level || !["learning", "shaky"].includes(row.state)) return { row, passed: correct >= GATE.pass, stuck: false };
  if (correct < GATE.pass) {
    row.gate_misses += 1;
    return { row, passed: false, stuck: row.gate_misses >= STUCK_AFTER };
  }
  row.gate_misses = 0;
  if (row.state === "shaky") return { row: master(row, today, 2), passed: true, stuck: false };
  if (level >= GATE.levels) {
    if (row.mission) return { row: { ...master(row, today, 1), mission: 0, assigned: 0 }, passed: true, stuck: false };
    row.state = "story";
    row.gate_level = GATE.levels + 1;
  } else row.gate_level = level + 1;
  return { row, passed: true, stuck: false };
}

function master(row: TopicRow, today: string, box: number): TopicRow {
  return { ...row, state: "mastered", box, due: due(today, box), review_misses: 0, gate_misses: 0 };
}

/** Back to the story: the first mastery pass. */
export function storyStep(t: TopicRow, correct: number, total: number, today: string): { row: TopicRow; passed: boolean } {
  const passed = total > 0 && correct >= total - 1 && correct >= 1;
  if (!passed || t.state !== "story") return { row: t, passed };
  return { row: { ...t, state: "practice", passes: Math.max(t.passes, 1), updated: today }, passed };
}

/** Mixed practice with no tip on screen: each topic in it with enough right answers gets a pass. */
export function mixedStep(t: TopicRow, correct: number, total: number, today: string): { row: TopicRow; passed: boolean; mastered: boolean } {
  const passed = total > 0 && correct >= Math.max(1, total - 1);
  if (!passed || t.state !== "practice") return { row: t, passed, mastered: false };
  const row = { ...t, passes: t.passes + 1, nohint: t.nohint + 1, updated: today };
  if (row.passes >= MASTERY_PASSES && row.nohint >= 1) return { row: master(row, today, 1), passed, mastered: true };
  return { row, passed, mastered: false };
}

/** One spaced-review answer for a mastered (or shaky) topic. */
export function reviewStep(t: TopicRow, correct: boolean, today: string): TopicRow {
  if (correct) {
    if (t.state === "shaky") return master(t, today, 2);
    const box = Math.min(t.box + 1, REVIEW_DAYS.length);
    return { ...t, box, due: due(today, box), review_misses: 0, updated: today };
  }
  const misses = t.review_misses + 1;
  return { ...t, box: 1, due: due(today, 1), review_misses: misses, last_miss: today, updated: today,
    state: misses >= 2 && t.state === "mastered" ? "shaky" : t.state, gate_level: misses >= 2 ? 2 : t.gate_level };
}

export interface PlacementState { stage: number; best: number | null; failedAt: number | null; codes: Record<string, number>; missed: string[]; rounds: { stage: number; correct: number }[] }
export const newPlacement = (): PlacementState => ({ stage: PLACEMENT.start, best: null, failedAt: null, codes: {}, missed: [], rounds: [] });

/** After a round of PLACEMENT.size: the next stage to test, or the stage the student is placed at. */
export function placementNext(s: PlacementState, correct: number): { state: PlacementState; placed: number | null } {
  const st: PlacementState = { ...s, rounds: [...s.rounds, { stage: s.stage, correct }] };
  if (correct >= PLACEMENT.pass) {
    st.best = Math.max(st.best ?? -1, s.stage);
    const up = s.stage + 1;
    if (up > MAX_STAGE || (st.failedAt !== null && up >= st.failedAt)) return { state: st, placed: st.best };
    return { state: { ...st, stage: up }, placed: null };
  }
  st.failedAt = st.failedAt === null ? s.stage : Math.min(st.failedAt, s.stage);
  if (st.best !== null) return { state: st, placed: st.best };
  if (s.stage <= 0) return { state: st, placed: 0 };
  return { state: { ...st, stage: s.stage - 1 }, placed: null };
}

/** One rank for both strands: the lower result, but at most one rank below the higher. Ranks start at 1. */
export function combineRank(reading: number, grammarStage: number, maxRank: number): number {
  const lo = Math.min(reading, grammarStage), hi = Math.max(reading, grammarStage);
  return Math.min(maxRank, Math.max(1, lo, hi - 1));
}
