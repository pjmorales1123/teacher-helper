// Re-grades answers sent by a student's device from the item keys, stores them, and pays capped XP.
import type { Db } from "../../db/connection.ts";
import { todayLocal } from "../dates.ts";
import { nextStreak } from "../progression.ts";
import { getProgress, updateProgress } from "../repo.ts";
import { logXp } from "../xp-log.ts";
import type { FBank } from "./bank.ts";
import { gradeItem } from "./grade.ts";
import { addAnswers, getState, setState, type AnswerRow } from "./repo.ts";
import { XP_F } from "./rules.ts";
import type { Instance } from "./types.ts";

export interface Given { key: string; r: unknown; ms?: number }
export interface Scored { key: string; item: Instance; correct: boolean; code: string | null; ms: number | null }

export function scoreAnswers(bank: FBank, given: unknown): Scored[] {
  if (!Array.isArray(given)) return [];
  const out: Scored[] = [];
  for (const g of given as Given[]) {
    const item = typeof g?.key === "string" ? bank.item(g.key) : undefined;
    if (!item || out.some((o) => o.key === g.key)) continue;
    const { correct, code } = gradeItem(item, g.r);
    const ms = Number.isFinite(Number(g.ms)) && Number(g.ms) > 0 ? Math.round(Number(g.ms)) : null;
    out.push({ key: g.key, item, correct, code, ms });
  }
  return out;
}

export function storeAnswers(db: Db, sid: string, context: string, scored: Scored[], given: unknown, day = todayLocal()): void {
  const raw = new Map((Array.isArray(given) ? given as Given[] : []).map((g) => [g?.key, g?.r]));
  const rows: AnswerRow[] = scored.map((s) => ({
    student_id: sid, item_key: s.key, topic: s.item.topic, stage: s.item.stage, context, correct: s.correct ? 1 : 0,
    code: s.code, response: JSON.stringify(raw.get(s.key) ?? null).slice(0, 500), ms: s.ms, day,
  }));
  addAnswers(db, rows);
}

/** Correct answers given faster than XP_F.fastMs earn nothing. Grammar XP stops at XP_F.cap a day. */
export const answerXp = (scored: Scored[], per: number = XP_F.correct): number =>
  scored.filter((s) => s.correct && (s.ms === null || s.ms >= XP_F.fastMs)).length * per;

export function payXp(db: Db, sid: string, amount: number): number {
  const today = todayLocal();
  const st = getState(db, sid);
  const used = st.xp_day === today ? st.xp_today : 0;
  const xp = Math.max(0, Math.min(amount, XP_F.cap - used));
  setState(db, sid, { xp_day: today, xp_today: used + xp });
  const p = getProgress(db, sid);
  updateProgress(db, sid, { xp: p.xp + xp, streak: nextStreak(p, today), last_active: today });
  if (xp) logXp(db, sid, today, xp);
  return xp;
}
