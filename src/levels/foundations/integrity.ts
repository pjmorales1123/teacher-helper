// Signals that a result may not be the student's own work. They only raise a flag for the teacher; nothing is taken away.
import type { Db } from "../../db/connection.ts";
import { addDays, todayLocal } from "../dates.ts";
import { addFlag, answersSince } from "./repo.ts";
import type { Scored } from "./score.ts";

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)]! : 0;
};

/** Many right answers in under two seconds each. */
export function checkRapid(db: Db, sid: string, scored: Scored[], where: string): void {
  const timed = scored.filter((s) => s.ms !== null);
  const fast = timed.filter((s) => s.ms! < 2000 && s.correct).length;
  if (timed.length >= 5 && fast / timed.length >= 0.6) {
    addFlag(db, sid, "rapid", `${fast} of ${timed.length} answers in ${where} came in under 2 seconds each.`);
  }
}

/** After a Challenge or Checkpoint: compare with the student's own drill work and with classmates. */
export function checkTest(db: Db, sid: string, section: string, stage: number, testName: string, scored: Scored[]): void {
  const today = todayLocal();
  const recent = answersSince(db, sid, addDays(today, -14)).filter((a) => ["gate", "mixed", "review", "story"].includes(a.context));
  const pct = scored.length ? scored.filter((s) => s.correct).length / scored.length : 0;
  if (recent.length >= 15) {
    const drill = recent.filter((a) => a.correct).length / recent.length;
    if (pct >= 0.9 && drill < 0.6) {
      addFlag(db, sid, "ability-jump", `Scored ${Math.round(pct * 100)}% on the ${testName} but about ${Math.round(drill * 100)}% on drills in the last two weeks.`, stage);
    }
    const drillMs = median(recent.map((a) => a.ms ?? 0).filter((m) => m > 0));
    const testMs = median(scored.map((s) => s.ms ?? 0).filter((m) => m > 0));
    if (drillMs > 0 && testMs > 0 && testMs < drillMs * 0.4) {
      addFlag(db, sid, "speed-change", `Answered the ${testName} more than twice as fast as usual (about ${Math.round(testMs / 1000)}s an item, usually ${Math.round(drillMs / 1000)}s).`, stage);
    }
  }
  const wrong = scored.filter((s) => !s.correct && s.code !== null);
  if (wrong.length >= 3 && section) {
    const rows = db.prepare(`SELECT a.student_id, a.item_key, a.response FROM lf_answers a JOIN students s ON s.id = a.student_id
      WHERE a.day = ? AND a.context IN ('challenge','checkpoint') AND a.correct = 0 AND s.section = ? AND a.student_id <> ?`).all(today, section, sid) as { student_id: string; item_key: string; response: string }[];
    const mine = db.prepare("SELECT item_key, response FROM lf_answers WHERE student_id = ? AND day = ? AND context IN ('challenge','checkpoint') AND correct = 0").all(sid, today) as { item_key: string; response: string }[];
    const myKeys = new Set(mine.map((m) => `${m.item_key}|${m.response}`));
    const shared = new Map<string, number>();
    for (const r of rows) if (myKeys.has(`${r.item_key}|${r.response}`)) shared.set(r.student_id, (shared.get(r.student_id) ?? 0) + 1);
    for (const [other, n] of shared) {
      if (n < 3) continue;
      const name = (db.prepare("SELECT name FROM students WHERE id = ?").get(other) as { name: string } | undefined)?.name ?? other;
      addFlag(db, sid, "shared-wrong", `Gave the same ${n} wrong answers as ${name} on the ${testName} today.`, stage);
    }
  }
}

/** Passed a stage recently but keeps missing that stage's topics in review. */
export function checkAfterPass(db: Db, sid: string, stage: number): void {
  const today = todayLocal();
  const passed = db.prepare("SELECT day FROM lf_rank_parts WHERE student_id = ? AND rank = ? AND part = 'grammar' AND how = 'test'").get(sid, stage) as { day: string } | undefined;
  if (!passed || passed.day < addDays(today, -21)) return;
  const rev = answersSince(db, sid, passed.day).filter((a) => a.context === "review" && a.stage === stage);
  if (rev.length >= 4 && rev.filter((a) => a.correct).length / rev.length < 0.5) {
    addFlag(db, sid, "pass-then-miss", `Passed the stage ${stage} Challenge on ${passed.day} but has missed most review items on it since.`, stage);
  }
}
