// Badge definitions and the rule that decides which a student has earned.
import { LEVELS } from "./meta.ts";

export interface BadgeDef {
  id: string;
  name: string;
  hint: string;
}

export const BADGES: BadgeDef[] = [
  { id: "first-quest", name: "First story", hint: "Finish your first story." },
  { id: "perfect-quest", name: "All correct", hint: "Get every question right in a story." },
  { id: "streak-3", name: "3 days in a row", hint: "Play three days in a row." },
  { id: "streak-7", name: "7 days in a row", hint: "Play seven days in a row." },
  { id: "reviewer-10", name: "10 word reviews", hint: "Finish ten word reviews." },
  { id: "word-keeper", name: "10 words learned", hint: "Master ten words (box 5)." },
  { id: "flawless-challenge", name: "100% on a Challenge", hint: "Score 100% on a Challenge." },
  { id: "rush-clear", name: "Rush set cleared", hint: "Clear a Grammar Rush set (8 of 10 with hearts left)." },
  { id: "rush-flawless", name: "Rush 10 of 10", hint: "A Grammar Rush run with 10 of 10 and all hearts." },
  ...LEVELS.slice(1).map((l) => ({ id: `level-${l.level}`, name: `Reached ${l.name}`, hint: `Reach ${l.name}.` })),
];

export interface BadgeContext {
  attempts: number;
  perfectQuest: boolean;
  streak: number;
  reviews: number;
  mastered: number;
  flawlessChallenge: boolean;
  level: number;
}

/** Every badge the context qualifies for; the repo ignores ones already held. */
export function earnedBadges(c: BadgeContext): string[] {
  const out: string[] = [];
  if (c.attempts >= 1) out.push("first-quest");
  if (c.perfectQuest) out.push("perfect-quest");
  if (c.streak >= 3) out.push("streak-3");
  if (c.streak >= 7) out.push("streak-7");
  if (c.reviews >= 10) out.push("reviewer-10");
  if (c.mastered >= 10) out.push("word-keeper");
  if (c.flawlessChallenge) out.push("flawless-challenge");
  for (const l of LEVELS) if (l.level > 1 && c.level >= l.level) out.push(`level-${l.level}`);
  return out;
}
