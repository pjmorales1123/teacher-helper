// One rank for reading and grammar: a rank goes up only when both parts of its Challenge are passed.
import { getSetting, type Db } from "../../db/connection.ts";
import { todayLocal } from "../dates.ts";
import { MAX_LEVEL, mainLevel, type MainLevel } from "../meta.ts";
import { getProgress, updateProgress } from "../repo.ts";
import type { FBank } from "./bank.ts";
import { addPart, getState, hasPart } from "./repo.ts";

export const grammarRankOn = (db: Db): boolean => getSetting(db, "lf_grammar_rank", "1") === "1";

/** The grammar part counts as done when the setting is off, it was passed, or no grammar is written between the student's stage and this rank. */
export function grammarPartDone(db: Db, bank: FBank, sid: string, rank: number): boolean {
  if (!grammarRankOn(db) || hasPart(db, sid, rank, "grammar")) return true;
  const ws = getState(db, sid).stage;
  if (ws > rank) return true;
  for (let s = ws; s <= rank; s++) if (bank.stageTopics(s).length) return false;
  return true;
}

export function partsFor(db: Db, bank: FBank, sid: string, rank: number): { reading: boolean; grammar: boolean; grammarNeeded: boolean } {
  return { reading: hasPart(db, sid, rank, "reading"), grammar: grammarPartDone(db, bank, sid, rank), grammarNeeded: grammarRankOn(db) && !grammarPartDone(db, bank, sid, rank) };
}

/** Records a passed part, then raises the rank while both parts of the current rank are done. Returns the new rank or null. */
export function recordPart(db: Db, bank: FBank, sid: string, rank: number, part: "reading" | "grammar", how = "test"): number | null {
  const today = todayLocal();
  addPart(db, sid, rank, part, how, today);
  let p = getProgress(db, sid);
  let raised: number | null = null;
  while (p.level < MAX_LEVEL && hasPart(db, sid, p.level, "reading") && grammarPartDone(db, bank, sid, p.level)) {
    updateProgress(db, sid, { level: p.level + 1, last_active: today });
    raised = p.level + 1;
    p = getProgress(db, sid);
  }
  return raised;
}

/** The student's one visible level, from their rank and grammar stage. */
export function mainLevelOf(db: Db, sid: string): MainLevel {
  return mainLevel(getProgress(db, sid).level, getState(db, sid).stage);
}
