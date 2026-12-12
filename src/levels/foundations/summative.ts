// Stage Challenge and Checkpoint: picked and graded on the server, answers never sent before the end.
import { demoFlags } from "../../demo/flags.ts";
import { getSetting, type Db } from "../../db/connection.ts";
import { getStudent } from "../../features/students/repo.ts";
import { bad } from "../../lib/http.ts";
import { addDays, todayLocal } from "../dates.ts";
import { levelMeta } from "../meta.ts";
import type { FBank } from "./bank.ts";
import { answerOf } from "./grade.ts";
import { checkRapid, checkTest } from "./integrity.ts";
import { GLOBAL_MISTAKES, stageName } from "./meta.ts";
import { mainLevelOf, recordPart } from "./rank.ts";
import { getState, saveTopic, seenKeys, setState, topicRow, topicRows } from "./repo.ts";
import { CHALLENGE, CHECKPOINT, XP_F } from "./rules.ts";
import { payXp, scoreAnswers, storeAnswers } from "./score.ts";
import { challengeSet, checkpointSet, toPublic } from "./select.ts";

export type TestKind = "challenge" | "checkpoint";
interface TestRow { id: number; student_id: string; kind: TestKind; stage: number; keys: string; score: number | null; total: number; passed: number | null; started_at: string; finished_at: string | null }

export const classPin = (db: Db): string => getSetting(db, "lf_class_pin", "");

/** Whether the stage Challenge is open: every topic of the working stage mastered. */
export function challengeStatus(db: Db, bank: FBank, sid: string): { stage: number; open: boolean; topicsLeft: number; triedToday: boolean } {
  const st = getState(db, sid);
  const rows = topicRows(db, sid);
  const topics = bank.stageTopics(st.stage);
  const left = topics.filter((t) => !["mastered", "shaky"].includes(rows.get(t.id)?.state ?? "new")).length;
  return { stage: st.stage, open: topics.length > 0 && left === 0, topicsLeft: left, triedToday: triedToday(db, sid, "challenge") };
}

const triedToday = (db: Db, sid: string, kind: TestKind) =>
  Boolean(db.prepare("SELECT 1 FROM lf_tests WHERE student_id = ? AND kind = ? AND finished_at IS NOT NULL AND date(finished_at, 'localtime') = ?").get(sid, kind, todayLocal()));

export function startTest(db: Db, bank: FBank, sid: string, kind: TestKind, pin: unknown) {
  const st = getState(db, sid);
  const set = classPin(db);
  const inClass = set !== "" && String(pin ?? "").trim() === set;
  if (set && !inClass) bad("Ask your teacher for today's class PIN.");
  const open = db.prepare("SELECT * FROM lf_tests WHERE student_id = ? AND kind = ? AND finished_at IS NULL ORDER BY id DESC").get(sid, kind) as TestRow | undefined;
  let row = open;
  if (!row) {
    const stage = kind === "challenge" ? st.stage : st.checkpoint;
    if (stage === null) bad("There is no check-up waiting.");
    if (kind === "challenge" && !challengeStatus(db, bank, sid).open) bad("Master every topic of this stage first.");
    if (!inClass && triedToday(db, sid, kind)) bad("You can try again tomorrow, or in class with your teacher's PIN.");
    const seen = seenKeys(db, sid, addDays(todayLocal(), -30));
    const items = kind === "challenge" ? challengeSet(bank, stage, seen) : checkpointSet(bank, stage, seen);
    const id = Number(db.prepare("INSERT INTO lf_tests (student_id, kind, stage, keys, total) VALUES (?, ?, ?, ?, ?)")
      .run(sid, kind, stage, JSON.stringify(items.map((i) => i.key)), items.length).lastInsertRowid);
    row = db.prepare("SELECT * FROM lf_tests WHERE id = ?").get(id) as unknown as TestRow;
  }
  const keys = JSON.parse(row.keys) as string[];
  const passMark = kind === "challenge" ? Math.ceil(row.total * CHALLENGE.pass) : CHECKPOINT.pass;
  return { id: row.id, kind, stage: row.stage, stageName: stageName(row.stage), passMark, items: keys.map((k) => bank.item(k)).filter((i) => i !== undefined).map(toPublic) };
}

export function finishTest(db: Db, bank: FBank, sid: string, id: number, answers: unknown) {
  let row = db.prepare("SELECT * FROM lf_tests WHERE id = ? AND student_id = ?").get(id, sid) as TestRow | undefined;
  if (demoFlags.lenientKeys && (!row || row.finished_at)) {
    // Hosted demo replay: test ids and questions differ on a fresh demo server.
    row = db.prepare("SELECT * FROM lf_tests WHERE student_id = ? AND finished_at IS NULL ORDER BY id DESC").get(sid) as TestRow | undefined;
  }
  if (!row) bad("Test not found.");
  if (row.finished_at) bad("This test is already finished.");
  const test = row;
  let keys = new Set(JSON.parse(row.keys) as string[]);
  let scored = scoreAnswers(bank, answers).filter((s) => keys.has(s.key));
  if (demoFlags.lenientKeys && !scored.length) {
    scored = scoreAnswers(bank, answers).filter((s) => s.item.stage <= test.stage).slice(0, test.total);
    keys = new Set(scored.map((s) => s.key));
  }
  storeAnswers(db, sid, row.kind, scored, answers);
  const score = scored.filter((s) => s.correct).length;
  const passed = row.kind === "challenge" ? score >= Math.ceil(row.total * CHALLENGE.pass) : score >= CHECKPOINT.pass;
  db.prepare("UPDATE lf_tests SET score = ?, passed = ?, finished_at = datetime('now') WHERE id = ?").run(score, passed ? 1 : 0, row.id);
  const today = todayLocal();
  const before = mainLevelOf(db, sid);
  let rankUp: number | null = null;
  const missions: string[] = [];
  if (row.kind === "challenge" && passed) {
    setState(db, sid, { stage: row.stage + 1 });
    rankUp = row.stage >= 1 ? recordPart(db, bank, sid, row.stage, "grammar") : null;
  }
  if (row.kind === "checkpoint") {
    const wrongTopics = new Set(scored.filter((s) => !s.correct).map((s) => s.item.topic));
    for (const t of bank.stageTopics(row.stage)) {
      const tr = topicRow(db, sid, t.id);
      if (!passed && wrongTopics.has(t.id) && missions.length < 3) {
        missions.push(t.title);
        saveTopic(db, { ...tr, state: "learning", gate_level: 2, gate_misses: 0, mission: 1, updated: today });
      } else if (tr.state === "mastered" || tr.state === "shaky") {
        saveTopic(db, { ...tr, state: "mastered", box: Math.max(tr.box, 2), due: addDays(today, 3), review_misses: 0, last_miss: null, updated: today });
      }
    }
    setState(db, sid, { checkpoint: null });
  }
  const xp = payXp(db, sid, passed ? (row.kind === "challenge" ? XP_F.challenge : XP_F.checkpoint) : 0);
  checkRapid(db, sid, scored, `the ${stageName(row.stage)} ${row.kind}`);
  checkTest(db, sid, getStudent(db, sid)?.section ?? "", row.stage, `${stageName(row.stage)} ${row.kind === "challenge" ? "Challenge" : "check-up"}`, scored);
  const say = (code: string | null, topic: string) => (code ? bank.topic(topic)?.mistakes[code]?.say ?? GLOBAL_MISTAKES[code]?.say ?? null : null);
  return {
    kind: row.kind, stage: row.stage, stageName: stageName(row.stage), score, total: row.total, passed, xp, missions,
    rankUp, rankName: rankUp ? levelMeta(rankUp).name : null, nextStage: getState(db, sid).stage,
    main: mainLevelOf(db, sid), levelUp: mainLevelOf(db, sid).number > before.number ? mainLevelOf(db, sid) : null,
    results: [...keys].map((k) => {
      const item = bank.item(k)!;
      const s = scored.find((x) => x.key === k);
      return { key: k, prompt: item.prompt, correct: Boolean(s?.correct), answer: answerOf(item), why: item.why, say: say(s?.code ?? null, item.topic) };
    }),
  };
}
