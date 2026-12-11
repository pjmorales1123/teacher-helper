// Applies practice events sent by a student's device (online or replayed from the offline outbox). Idempotent by event id.
import type { Db } from "../../db/connection.ts";
import { addDays, todayLocal } from "../dates.ts";
import type { FBank } from "./bank.ts";
import { checkAfterPass, checkRapid } from "./integrity.ts";
import { stageName } from "./meta.ts";
import { addFlag, eventResult, getState, saveEvent, saveTopic, setState, topicRow, topicRows } from "./repo.ts";
import { CHECKPOINT, XP_F, gateStep, mixedStep, reviewStep, storyStep } from "./rules.ts";
import { answerXp, payXp, scoreAnswers, storeAnswers, type Scored } from "./score.ts";

export interface FEvent { eid: string; kind: string; topic?: string; level?: number; answers?: unknown; at?: string }
export interface EventResult {
  eid: string; kind: string; correct: number; total: number; passed: boolean; xp: number;
  stuck?: boolean; mastered?: string[]; codes: string[]; results: { key: string; correct: boolean; code: string | null }[];
}

const KINDS = new Set(["gate", "story", "mixed", "review", "check", "read"]);

export function applyEvent(db: Db, bank: FBank, sid: string, ev: FEvent): EventResult {
  const done = eventResult(db, sid, String(ev.eid ?? "")) as EventResult | undefined;
  if (done) return done;
  if (!ev.eid || !KINDS.has(ev.kind)) throw new Error("Unknown practice event.");
  const today = todayLocal();
  let scored = scoreAnswers(bank, ev.answers);
  if (ev.topic && ev.kind !== "mixed" && ev.kind !== "review") scored = scored.filter((s) => s.item.topic === ev.topic);
  storeAnswers(db, sid, ev.kind, scored, ev.answers, today);
  const correct = scored.filter((s) => s.correct).length;
  const res: EventResult = {
    eid: ev.eid, kind: ev.kind, correct, total: scored.length, passed: false, xp: 0,
    codes: [...new Set(scored.map((s) => s.code).filter((c): c is string => Boolean(c)))],
    results: scored.map((s) => ({ key: s.key, correct: s.correct, code: s.code })),
  };
  let xp = answerXp(scored);
  const topic = ev.topic ? bank.topic(ev.topic) : undefined;
  if (ev.kind === "gate" && topic && scored.length) {
    const step = gateStep(topicRow(db, sid, topic.id), Number(ev.level), correct, today);
    saveTopic(db, step.row);
    res.passed = step.passed;
    res.stuck = step.stuck;
    if (step.passed) xp += XP_F.gate;
    if (step.row.state === "mastered") res.mastered = [topic.id];
    if (step.stuck) addFlag(db, sid, "stuck", `Missed level ${ev.level} drills of "${topic.title}" ${step.row.gate_misses} times in a row.`, topic.stage, topic.id);
  } else if (ev.kind === "story" && topic) {
    const step = storyStep(topicRow(db, sid, topic.id), correct, scored.length, today);
    saveTopic(db, step.row);
    res.passed = step.passed;
    if (step.passed) xp += XP_F.story;
  } else if (ev.kind === "mixed") {
    res.mastered = [];
    for (const [tid, mine] of byTopic(scored)) {
      const step = mixedStep(topicRow(db, sid, tid), mine.filter((s) => s.correct).length, mine.length, today);
      saveTopic(db, step.row);
      if (step.mastered) { res.mastered.push(tid); xp += XP_F.mastered; }
    }
    res.passed = scored.length > 0 && correct >= scored.length - 1;
  } else if (ev.kind === "review") {
    for (const [tid, mine] of byTopic(scored)) {
      const row = topicRow(db, sid, tid);
      if (row.state !== "mastered" && row.state !== "shaky") continue;
      const after = reviewStep(row, mine.every((s) => s.correct), today);
      saveTopic(db, after);
      if (after.state === "shaky" && row.state !== "shaky") res.codes.push(`shaky:${tid}`);
    }
    xp = answerXp(scored, XP_F.review);
    res.passed = correct === scored.length;
    afterReview(db, bank, sid, today);
  }
  checkRapid(db, sid, scored, ev.kind === "gate" ? "a drill" : `${ev.kind} practice`);
  res.xp = payXp(db, sid, xp);
  saveEvent(db, sid, ev.eid, res);
  return res;
}

function byTopic(scored: Scored[]): Map<string, Scored[]> {
  const m = new Map<string, Scored[]>();
  for (const s of scored) m.set(s.item.topic, [...(m.get(s.item.topic) ?? []), s]);
  return m;
}

/** Misses on two or more topics of an earlier stage within the window open a Checkpoint for that stage. */
function afterReview(db: Db, bank: FBank, sid: string, today: string): void {
  const st = getState(db, sid);
  const rows = [...topicRows(db, sid).values()];
  for (let s = 0; s < st.stage; s++) {
    checkAfterPass(db, sid, s);
    if (st.checkpoint !== null) continue;
    const missed = rows.filter((r) => bank.topic(r.topic)?.stage === s && r.last_miss && r.last_miss >= addDays(today, -CHECKPOINT.window));
    if (missed.length >= 2) {
      setState(db, sid, { checkpoint: s });
      addFlag(db, sid, "checkpoint", `Missed review items on ${missed.length} ${stageName(s)} topics; a ${stageName(s)} Checkpoint is now open.`, s);
      return;
    }
  }
}
