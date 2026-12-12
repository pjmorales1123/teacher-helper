// The student's grammar path: what is due, what comes next, and the packs a device needs to practise offline.
import type { Db } from "../../db/connection.ts";
import { addDays, todayLocal } from "../dates.ts";
import { getProgress } from "../repo.ts";
import { LEVEL_TITLES } from "../meta.ts";
import type { FBank } from "./bank.ts";
import { GLOBAL_MISTAKES, stageName } from "./meta.ts";
import { partsFor } from "./rank.ts";
import { getState, seenKeys, topicRows, type TopicRow } from "./repo.ts";
import { classPin, challengeStatus } from "./summative.ts";
import { gateSets, mixedSet, reviewSet } from "./select.ts";
import type { Topic } from "./types.ts";

export interface NextStep { kind: "placement" | "review" | "checkpoint" | "keep-sharp" | "mission" | "topic" | "mixed" | "challenge" | "done"; topic?: string; label: string }

const view = (t: Topic, r: TopicRow | undefined) => ({
  id: t.id, title: t.title, stage: t.stage, state: r?.state ?? "new", gateLevel: r?.gate_level ?? 1, passes: r?.passes ?? 0,
  mission: Boolean(r?.mission), assigned: Boolean(r?.assigned), due: r?.due ?? null, status: t.status,
});

export function grammarHome(db: Db, bank: FBank, sid: string) {
  const st = getState(db, sid);
  const rows = topicRows(db, sid);
  const today = todayLocal();
  const p = getProgress(db, sid);
  const stageTopics = bank.stageTopics(st.stage).map((t) => view(t, rows.get(t.id)));
  const missions = bank.topics.filter((t) => rows.get(t.id)?.mission || rows.get(t.id)?.assigned).filter((t) => rows.get(t.id)?.state !== "mastered").map((t) => view(t, rows.get(t.id)));
  const shaky = bank.topics.filter((t) => rows.get(t.id)?.state === "shaky").map((t) => view(t, rows.get(t.id)));
  const reviewDue = [...rows.values()].filter((r) => ["mastered", "shaky"].includes(r.state) && r.due && r.due <= today).length;
  const challenge = challengeStatus(db, bank, sid);
  const parts = partsFor(db, bank, sid, p.level);
  const practising = [...rows.values()].some((r) => r.state === "practice");
  // Counted from the student's own practice events, so topics credited by placement earn nothing here.
  const ev = db.prepare(`SELECT
      (SELECT COUNT(*) FROM lf_events WHERE student_id = ? AND json_extract(result, '$.kind') = 'gate' AND json_extract(result, '$.passed') = 1) AS drills,
      (SELECT COUNT(DISTINCT m.value) FROM lf_events e, json_each(e.result, '$.mastered') m WHERE e.student_id = ?) AS topics,
      (SELECT COUNT(*) FROM lf_tests WHERE student_id = ? AND kind = 'challenge' AND passed = 1) AS levels`).get(sid, sid, sid) as { drills: number; topics: number; levels: number };
  const wins = { drills: ev.drills, topics: ev.topics, levels: ev.levels };
  const next = nextStep(st.placed === 1, reviewDue, st.checkpoint, shaky, missions, stageTopics, practising, challenge.open);
  return {
    placed: st.placed === 1, stage: st.stage, stageName: stageName(st.stage), stageTitle: LEVEL_TITLES[st.stage] ?? stageName(st.stage), written: stageTopics.length > 0,
    topics: stageTopics, missions, shaky, reviewDue: Math.min(reviewDue, 5), checkpoint: st.checkpoint === null ? null : { stage: st.checkpoint, stageName: stageName(st.checkpoint), stageTitle: LEVEL_TITLES[st.checkpoint] ?? stageName(st.checkpoint) },
    challenge, pinRequired: classPin(db) !== "", parts, next, xpToday: st.xp_day === today ? st.xp_today : 0, wins,
  };
}

function nextStep(placed: boolean, reviewDue: number, checkpoint: number | null, shaky: { id: string; title: string }[], missions: { id: string; title: string }[],
  topics: { id: string; title: string; state: string }[], practising: boolean, challengeOpen: boolean): NextStep {
  if (!placed) return { kind: "placement", label: "Find your grammar starting point" };
  if (reviewDue) return { kind: "review", label: `Review: ${Math.min(reviewDue, 5)} ${Math.min(reviewDue, 5) === 1 ? "item" : "items"}` };
  if (checkpoint !== null) return { kind: "checkpoint", label: `Check-up: ${LEVEL_TITLES[checkpoint] ?? stageName(checkpoint)}` };
  if (shaky[0]) return { kind: "keep-sharp", topic: shaky[0].id, label: `Review: ${shaky[0].title}` };
  if (missions[0]) return { kind: "mission", topic: missions[0].id, label: `Catch-up topic: ${missions[0].title}` };
  const doing = topics.find((t) => ["learning", "story"].includes(t.state));
  if (doing) return { kind: "topic", topic: doing.id, label: doing.title };
  if (practising) return { kind: "mixed", label: "Mixed practice" };
  const fresh = topics.find((t) => t.state === "new");
  if (fresh) return { kind: "topic", topic: fresh.id, label: fresh.title };
  if (challengeOpen) return { kind: "challenge", label: "Grammar Challenge" };
  return { kind: "done", label: "All grammar here is done for now" };
}

/** Everything one topic needs on the device: story, lesson, checks, three drill sets per level, story grammar. Answers included (practice is graded on the device and re-graded on sync). */
export function topicPack(db: Db, bank: FBank, sid: string, topicId: string) {
  const t = bank.topic(topicId);
  if (!t) return null;
  const items = bank.items(t.id);
  const row = topicRows(db, sid).get(t.id);
  return {
    topic: { id: t.id, title: t.title, stage: t.stage, stageName: stageName(t.stage), story: { title: t.story.title, text: t.story.text }, lesson: { ...t.lesson, check: undefined }, mistakes: { ...GLOBAL_MISTAKES, ...t.mistakes }, status: t.status },
    row: row ? { state: row.state, gateLevel: row.gate_level, gateMisses: row.gate_misses, mission: Boolean(row.mission) } : { state: "new", gateLevel: 1, gateMisses: 0, mission: false },
    read: items.filter((i) => i.key.startsWith(`${t.id}/read/`)),
    check: items.filter((i) => i.pool === "lesson"),
    gates: gateSets(bank, t.id, seenKeys(db, sid, addDays(todayLocal(), -30))),
    story: items.filter((i) => i.key.startsWith(`${t.id}/sg/`)),
  };
}

export function practicePack(db: Db, bank: FBank, sid: string, kind: "review" | "mixed") {
  const rows = topicRows(db, sid);
  const seen = seenKeys(db, sid, addDays(todayLocal(), -14));
  const items = kind === "review" ? reviewSet(bank, rows, todayLocal(), seen) : mixedSet(bank, rows, seen);
  const mistakes: Record<string, string> = Object.fromEntries(Object.entries(GLOBAL_MISTAKES).map(([k, v]) => [k, v.say]));
  for (const i of items) for (const [k, v] of Object.entries(bank.topic(i.topic)?.mistakes ?? {})) mistakes[`${i.topic}:${k}`] = v.say;
  return { kind, items, mistakes };
}
