// What happens after a student finishes something: attempts, XP, streak,
// level-ups, word bank and badges. Shared by quest and review routes.
import type { Db } from "../db/connection.ts";
import { earnedBadges } from "./badges.ts";
import type { ContentStore } from "./content.ts";
import { todayLocal } from "./dates.ts";
import { gradeQuest, revealAnswer, skillStats, weakestSkills, type GradeOutcome } from "./engine.ts";
import { MAX_LEVEL, XP, levelMeta, stars } from "./meta.ts";
import { comboBonus, nextStreak, xpFor } from "./progression.ts";
import { addAttempt, awardBadges, bestByQuest, countAttempts, getProgress, listAttempts, updateProgress } from "./repo.ts";
import type { ItemResult, Quest } from "./types.ts";
import { isEvidence, passesSkill, type SkillMastery } from "./mastery.ts";
import { masteryFor } from "./view.ts";
import { addWords, applyReview, countMastered } from "./words.ts";
import { logXp } from "./xp-log.ts";
import type { FBank } from "./foundations/bank.ts";
import { mainLevelOf, recordPart } from "./foundations/rank.ts";
import type { MainLevel } from "./meta.ts";
import { recordQuestGrammar } from "./foundations/quest-grammar.ts";

export interface QuestFinish extends GradeOutcome {
  stars: number;
  xp: number;
  combo: number;
  firstPass: boolean;
  leveledUp: boolean;
  grammarPartNeeded: boolean; // passed the reading part of the rank Challenge; the grammar part is still to do
  level: number;
  levelName: string;
  main: MainLevel; // the one level the student sees
  newBadges: string[];
  review: { id: string; correct: boolean; answer: unknown; why: string }[];
  practice: { skill: string; accuracy: number; quests: { id: string; title: string }[] }[];
  practiceRun: boolean; // same-day replay of a passage already passed: no XP, no evidence
  evidence: { skill: string; label: string; correct: number; total: number; passed: boolean; noHint: boolean; focus: boolean;
    passesBefore: number; passesAfter: number; need: number; state: SkillMastery["state"]; justMastered: boolean }[];
  allMastered: boolean;
}

function refreshBadges(db: Db, studentId: string, extra: Partial<Parameters<typeof earnedBadges>[0]>): string[] {
  const p = getProgress(db, studentId);
  return awardBadges(db, studentId, earnedBadges({
    attempts: countAttempts(db, studentId), perfectQuest: false, flawlessChallenge: false,
    streak: p.streak, reviews: p.reviews, mastered: countMastered(db, studentId), level: p.level, ...extra,
  }));
}

/** Other quests in the level that practise the given skill (2+ items on it), new ones first. */
function questsForSkill(store: ContentStore, level: number, skill: string, except: string, bests: Map<string, { passed: number }>): { id: string; title: string }[] {
  return store.forLevel(level, "quest")
    .filter((q) => q.id !== except && q.items.filter((i) => i.skill === skill).length >= 2)
    .sort((a, b) => Number(Boolean(bests.get(a.id)?.passed)) - Number(Boolean(bests.get(b.id)?.passed)))
    .map((q) => ({ id: q.id, title: q.title }));
}

export function finishQuest(db: Db, store: ContentStore, studentId: string, quest: Quest, answers: Record<string, unknown>, fbank?: FBank): QuestFinish {
  const today = todayLocal();
  const outcome = gradeQuest(quest, answers);
  const bests = bestByQuest(db, studentId);
  const before = bests.get(quest.id);
  const firstPass = outcome.passed && !before?.passed;
  const p = getProgress(db, studentId);
  const masteryBefore = masteryFor(db, store, studentId, quest.level);
  const practiceRun = Boolean(before?.passed) && listAttempts(db, studentId, 50).some((a) => a.quest_id === quest.id && a.created_at.slice(0, 10) === today);
  addAttempt(db, { studentId, questId: quest.id, level: quest.level, kind: quest.kind, ...outcome });
  const masteryAfter = masteryFor(db, store, studentId, quest.level);

  const xp = practiceRun ? 0 : xpFor(quest.kind, outcome, firstPass);
  const rankPass = quest.kind === "challenge" && outcome.passed && quest.level === p.level && p.level < MAX_LEVEL;
  updateProgress(db, studentId, { xp: p.xp + xp, streak: nextStreak(p, today), last_active: today });
  if (fbank && !practiceRun) recordQuestGrammar(db, fbank, studentId, quest, answers);
  let leveledUp = false;
  if (rankPass && fbank) leveledUp = recordPart(db, fbank, studentId, p.level, "reading") !== null;
  else if (rankPass) { updateProgress(db, studentId, { level: p.level + 1 }); leveledUp = true; }
  const level = getProgress(db, studentId).level;
  const grammarPartNeeded = rankPass && !leveledUp;
  logXp(db, studentId, today, xp);
  if (quest.kind === "quest") addWords(db, studentId, quest.words, today);

  const perfect = outcome.total > 0 && outcome.score === outcome.total;
  const newBadges = refreshBadges(db, studentId, {
    perfectQuest: quest.kind === "quest" && perfect, flawlessChallenge: quest.kind === "challenge" && perfect,
  });

  const review = quest.items.map((it, i) => ({ id: it.id, correct: outcome.results[i]!.correct, answer: revealAnswer(it), why: it.why }));
  let practice: QuestFinish["practice"] = [];
  if (!outcome.passed) {
    const recent = quest.kind === "challenge"
      ? listAttempts(db, studentId, 20).map((a) => JSON.parse(a.results) as ItemResult[]) : [outcome.results];
    practice = weakestSkills(skillStats(recent), 2, 2).map((s) => ({
      skill: s.skill, accuracy: s.accuracy, quests: questsForSkill(store, quest.level, s.skill, quest.id, bests),
    })).filter((x) => x.quests.length);
  }
  const evidence = masteryAfter.filter((m) => isEvidence(quest, m.skill)).map((m) => {
    const b = masteryBefore.find((x) => x.skill === m.skill);
    const mine = outcome.results.filter((r) => r.skill === m.skill);
    const correct = mine.filter((r) => r.correct).length;
    return {
      skill: m.skill, label: m.label, correct, total: mine.length, passed: passesSkill(correct, mine.length),
      noHint: quest.tip?.skill !== m.skill, focus: quest.tip?.skill === m.skill,
      passesBefore: b?.passes ?? 0, passesAfter: m.passes, need: m.need, state: m.state, justMastered: m.mastered && !b?.mastered,
    };
  });
  return {
    ...outcome, stars: quest.kind === "quest" ? stars(outcome.score, outcome.total) : (outcome.passed ? 3 : 0),
    xp, combo: comboBonus(outcome.results), firstPass, leveledUp, grammarPartNeeded, level, levelName: levelMeta(level).name, main: mainLevelOf(db, studentId), newBadges, review, practice,
    practiceRun, evidence, allMastered: masteryAfter.every((m) => m.mastered),
  };
}

export interface ReviewFinish {
  correct: number;
  total: number;
  xp: number;
  newBadges: string[];
  results: { id: number; correct: boolean; answer: number }[];
}

export function finishReview(db: Db, studentId: string, answers: Map<number, number>, given: Record<string, unknown>): ReviewFinish {
  const today = todayLocal();
  const results = [...answers.entries()].map(([id, answer]) => {
    const correct = Number(given[String(id)]) === answer;
    applyReview(db, studentId, id, correct, today);
    return { id, correct, answer };
  });
  const correct = results.filter((r) => r.correct).length;
  const p = getProgress(db, studentId);
  const xp = correct * XP.reviewWord;
  updateProgress(db, studentId, { xp: p.xp + xp, reviews: p.reviews + 1, streak: nextStreak(p, today), last_active: today });
  logXp(db, studentId, today, xp);
  return { correct, total: results.length, xp, newBadges: refreshBadges(db, studentId, {}), results };
}
