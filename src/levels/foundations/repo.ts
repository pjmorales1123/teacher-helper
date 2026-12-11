// Grammar Foundations storage: per-student state, topic rows, answers, flags, rank parts.
import type { Db } from "../../db/connection.ts";

export interface FState { student_id: string; placed: number; stage: number; placement: string; checkpoint: number | null; xp_day: string | null; xp_today: number }
export type TopicStateName = "new" | "learning" | "story" | "practice" | "mastered" | "shaky";
export interface TopicRow {
  student_id: string; topic: string; state: TopicStateName; gate_level: number; gate_misses: number; passes: number; nohint: number;
  box: number; due: string | null; review_misses: number; last_miss: string | null; mission: number; assigned: number; started: string | null; updated: string | null;
}
export interface AnswerRow { item_key: string; topic: string; stage: number; context: string; correct: number; code: string | null; response: string | null; ms: number | null; day: string; student_id: string }

export function getState(db: Db, sid: string): FState {
  db.prepare("INSERT OR IGNORE INTO lf_state (student_id) VALUES (?)").run(sid);
  return db.prepare("SELECT * FROM lf_state WHERE student_id = ?").get(sid) as unknown as FState;
}

export function setState(db: Db, sid: string, patch: Partial<Omit<FState, "student_id">>): void {
  getState(db, sid);
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (!keys.length) return;
  db.prepare(`UPDATE lf_state SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE student_id = ?`)
    .run(...keys.map((k) => (patch[k] ?? null) as string | number | null), sid);
}

const blank = (sid: string, topic: string): TopicRow => ({
  student_id: sid, topic, state: "new", gate_level: 1, gate_misses: 0, passes: 0, nohint: 0, box: 0, due: null,
  review_misses: 0, last_miss: null, mission: 0, assigned: 0, started: null, updated: null,
});

export function topicRows(db: Db, sid: string): Map<string, TopicRow> {
  const rows = db.prepare("SELECT * FROM lf_topics WHERE student_id = ?").all(sid) as unknown as TopicRow[];
  return new Map(rows.map((r) => [r.topic, r]));
}

export function topicRow(db: Db, sid: string, topic: string): TopicRow {
  return (db.prepare("SELECT * FROM lf_topics WHERE student_id = ? AND topic = ?").get(sid, topic) as unknown as TopicRow | undefined) ?? blank(sid, topic);
}

export function saveTopic(db: Db, row: TopicRow): void {
  const cols = Object.keys(row) as (keyof TopicRow)[];
  db.prepare(`INSERT INTO lf_topics (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})
    ON CONFLICT(student_id, topic) DO UPDATE SET ${cols.filter((c) => c !== "student_id" && c !== "topic").map((c) => `${c} = excluded.${c}`).join(", ")}`)
    .run(...cols.map((c) => row[c] as string | number | null));
}

export function addAnswers(db: Db, rows: AnswerRow[]): void {
  const st = db.prepare(`INSERT INTO lf_answers (student_id, item_key, topic, stage, context, correct, code, response, ms, day)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const a of rows) st.run(a.student_id, a.item_key, a.topic, a.stage, a.context, a.correct, a.code, a.response, a.ms, a.day);
}

export function answersSince(db: Db, sid: string, day: string): AnswerRow[] {
  return db.prepare("SELECT * FROM lf_answers WHERE student_id = ? AND day >= ? ORDER BY id").all(sid, day) as unknown as AnswerRow[];
}

export function seenKeys(db: Db, sid: string, day: string): Set<string> {
  const rows = db.prepare("SELECT DISTINCT item_key FROM lf_answers WHERE student_id = ? AND day >= ?").all(sid, day) as { item_key: string }[];
  return new Set(rows.map((r) => r.item_key));
}

export function addFlag(db: Db, sid: string, kind: string, detail: string, stage: number | null = null, topic: string | null = null): void {
  const open = db.prepare("SELECT 1 FROM lf_flags WHERE student_id = ? AND kind = ? AND status = 'open' AND IFNULL(stage,-1) = IFNULL(?,-1) AND IFNULL(topic,'') = IFNULL(?,'')")
    .get(sid, kind, stage, topic);
  if (!open) db.prepare("INSERT INTO lf_flags (student_id, kind, stage, topic, detail) VALUES (?, ?, ?, ?, ?)").run(sid, kind, stage, topic, detail);
}

export function hasPart(db: Db, sid: string, rank: number, part: string): boolean {
  return Boolean(db.prepare("SELECT 1 FROM lf_rank_parts WHERE student_id = ? AND rank = ? AND part = ?").get(sid, rank, part));
}

export function addPart(db: Db, sid: string, rank: number, part: string, how: string, day: string): void {
  db.prepare("INSERT OR IGNORE INTO lf_rank_parts (student_id, rank, part, how, day) VALUES (?, ?, ?, ?, ?)").run(sid, rank, part, how, day);
}

export function eventResult(db: Db, sid: string, eid: string): unknown {
  const r = db.prepare("SELECT result FROM lf_events WHERE student_id = ? AND eid = ?").get(sid, eid) as { result: string } | undefined;
  return r ? JSON.parse(r.result) : undefined;
}

export function saveEvent(db: Db, sid: string, eid: string, result: unknown): void {
  db.prepare("INSERT OR IGNORE INTO lf_events (student_id, eid, result) VALUES (?, ?, ?)").run(sid, eid, JSON.stringify(result));
}
