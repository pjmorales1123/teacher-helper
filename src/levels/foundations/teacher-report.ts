// Teacher views of Grammar Foundations: the class at a glance and one student in detail.
import type { Db } from "../../db/connection.ts";
import { listStudents } from "../../features/students/repo.ts";
import { addDays, todayLocal } from "../dates.ts";
import { getProgress } from "../repo.ts";
import { levelMeta, mainLevel } from "../meta.ts";
import type { FBank } from "./bank.ts";
import { GLOBAL_MISTAKES, stageName } from "./meta.ts";
import { answersSince, getState, topicRows } from "./repo.ts";

interface FlagRow { id: number; student_id: string; kind: string; stage: number | null; topic: string | null; detail: string; status: string; created_at: string }

const sayOf = (bank: FBank, topic: string, code: string) => bank.topic(topic)?.mistakes[code]?.say ?? GLOBAL_MISTAKES[code]?.say ?? code;

export function grammarOverview(db: Db, bank: FBank, section?: string) {
  const since = addDays(todayLocal(), -14);
  const students = listStudents(db, section);
  const ids = new Set(students.map((s) => s.id));
  const names = new Map(students.map((s) => [s.id, s.name]));
  const flags = (db.prepare("SELECT * FROM lf_flags WHERE status = 'open' ORDER BY id DESC").all() as unknown as FlagRow[]).filter((f) => ids.has(f.student_id));
  const topicMiss = new Map<string, { wrong: number; total: number }>();
  const codes = new Map<string, { topic: string; code: string; n: number; students: Set<string> }>();
  const rows = students.map((s) => {
    const st = getState(db, s.id);
    const p = getProgress(db, s.id);
    const tr = topicRows(db, s.id);
    for (const a of answersSince(db, s.id, since)) {
      const m = topicMiss.get(a.topic) ?? { wrong: 0, total: 0 };
      m.total++; if (!a.correct) m.wrong++;
      topicMiss.set(a.topic, m);
      if (a.code && !a.topic.startsWith("rush-")) {
        const k = `${a.topic}|${a.code}`;
        const c = codes.get(k) ?? { topic: a.topic, code: a.code, n: 0, students: new Set<string>() };
        c.n++; c.students.add(s.id); codes.set(k, c);
      }
    }
    const stageTopics = bank.stageTopics(st.stage);
    const doing = stageTopics.find((t) => ["learning", "story", "practice"].includes(tr.get(t.id)?.state ?? ""));
    const stuck = [...tr.values()].filter((r) => r.gate_misses >= 2).map((r) => bank.topic(r.topic)?.title ?? r.topic);
    return {
      id: s.id, name: s.name, section: s.section, rank: p.level, rankName: levelMeta(p.level).name, main: mainLevel(p.level, st.stage), placed: st.placed === 1,
      stage: st.stage, stageName: stageName(st.stage), mastered: stageTopics.filter((t) => tr.get(t.id)?.state === "mastered").length,
      stageTopics: stageTopics.length, doing: doing?.title ?? null,
      missions: [...tr.values()].filter((r) => r.mission || r.assigned).map((r) => bank.topic(r.topic)?.title ?? r.topic),
      shaky: [...tr.values()].filter((r) => r.state === "shaky").length, stuck, flags: flags.filter((f) => f.student_id === s.id).length,
      checkpoint: st.checkpoint, lastActive: p.last_active,
    };
  });
  const weakTopics = [...topicMiss.entries()].filter(([t, m]) => m.total >= 5 && bank.topic(t))
    .map(([t, m]) => ({ topic: t, title: bank.topic(t)!.title, wrong: m.wrong, total: m.total, rate: m.wrong / m.total }))
    .sort((a, b) => b.rate - a.rate).slice(0, 6);
  const common = [...codes.values()].sort((a, b) => b.students.size - a.students.size || b.n - a.n).slice(0, 8)
    .map((c) => ({ topic: c.topic, title: bank.topic(c.topic)?.title ?? c.topic, code: c.code, say: sayOf(bank, c.topic, c.code), times: c.n, students: c.students.size }));
  return {
    students: rows, weakTopics, commonMistakes: common,
    answered: [...topicMiss.values()].reduce((n, m) => n + m.total, 0),
    stuck: rows.filter((r) => r.stuck.length).map((r) => ({ id: r.id, name: r.name, topics: r.stuck })),
    flags: flags.map((f) => ({ ...f, name: names.get(f.student_id) ?? f.student_id })),
  };
}

export function grammarStudent(db: Db, bank: FBank, sid: string) {
  const st = getState(db, sid);
  const tr = topicRows(db, sid);
  const recent = answersSince(db, sid, addDays(todayLocal(), -30));
  const mistakes = new Map<string, number>();
  for (const a of recent) if (a.code) mistakes.set(`${a.topic}|${a.code}`, (mistakes.get(`${a.topic}|${a.code}`) ?? 0) + 1);
  return {
    placed: st.placed === 1, stage: st.stage, stageName: stageName(st.stage), checkpoint: st.checkpoint,
    placement: JSON.parse(st.placement || "{}") as unknown,
    topics: bank.topics.map((t) => {
      const r = tr.get(t.id);
      return { id: t.id, title: t.title, stage: t.stage, stageName: stageName(t.stage), state: r?.state ?? "new", gateLevel: r?.gate_level ?? 1, gateMisses: r?.gate_misses ?? 0,
        passes: r?.passes ?? 0, box: r?.box ?? 0, due: r?.due ?? null, mission: Boolean(r?.mission), assigned: Boolean(r?.assigned) };
    }),
    mistakes: [...mistakes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => {
      const [topic, code] = k.split("|") as [string, string];
      return { topic, title: bank.topic(topic)?.title ?? topic, code, say: sayOf(bank, topic, code), times: n };
    }),
    accuracy: recent.length ? Math.round((recent.filter((a) => a.correct).length / recent.length) * 100) : null, answers: recent.length,
    tests: db.prepare("SELECT id, kind, stage, score, total, passed, started_at, finished_at FROM lf_tests WHERE student_id = ? ORDER BY id DESC LIMIT 10").all(sid),
    parts: db.prepare("SELECT rank, part, how, day FROM lf_rank_parts WHERE student_id = ? ORDER BY rank, part").all(sid),
    flags: db.prepare("SELECT * FROM lf_flags WHERE student_id = ? ORDER BY id DESC LIMIT 20").all(sid),
  };
}
