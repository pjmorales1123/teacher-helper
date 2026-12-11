// Grammar questions inside reading quests: stored with their mistake codes, and a no-tip pass for topics still earning passes.
import type { Db } from "../../db/connection.ts";
import { todayLocal } from "../dates.ts";
import type { Quest } from "../types.ts";
import type { FBank } from "./bank.ts";
import { saveTopic, topicRow } from "./repo.ts";
import { mixedStep } from "./rules.ts";
import { scoreAnswers, storeAnswers, type Given } from "./score.ts";

export function recordQuestGrammar(db: Db, bank: FBank, sid: string, quest: Quest, answers: Record<string, unknown>): void {
  const extra = bank.storyItems[quest.id];
  if (!extra?.length) return;
  const given: Given[] = extra.map((it, n) => {
    const raw = answers[`g${n + 1}`];
    const r = typeof raw === "number" ? it.choices[raw]?.t : raw;
    return { key: `quest/${quest.id}/g${n + 1}`, r };
  }).filter((g) => g.r !== undefined && g.r !== null && g.r !== "");
  const scored = scoreAnswers(bank, given);
  if (!scored.length) return;
  storeAnswers(db, sid, "read", scored, given);
  const today = todayLocal();
  const topics = new Set(scored.map((s) => s.item.topic));
  for (const t of topics) {
    const mine = scored.filter((s) => s.item.topic === t);
    const row = topicRow(db, sid, t);
    if (row.state === "practice") saveTopic(db, mixedStep(row, mine.filter((s) => s.correct).length, mine.length, today).row);
  }
}
