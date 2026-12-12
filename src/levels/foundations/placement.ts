// Grammar placement: rounds of four, up on 3 of 4, down to confirm, placed at the highest stage passed.
import type { Db } from "../../db/connection.ts";
import { addDays, todayLocal } from "../dates.ts";
import { MAX_LEVEL, levelMeta } from "../meta.ts";
import { mainLevelOf } from "./rank.ts";
import { countAttempts, getProgress, updateProgress } from "../repo.ts";
import type { FBank } from "./bank.ts";
import { stageName } from "./meta.ts";
import { addPart, getState, saveTopic, setState, topicRow } from "./repo.ts";
import { PLACEMENT, combineRank, newPlacement, placementNext, type PlacementState } from "./rules.ts";
import { scoreAnswers, storeAnswers } from "./score.ts";
import { placementRound, toPublic } from "./select.ts";
import { demoFlags } from "../../demo/flags.ts";

type Live = PlacementState & { keys?: string[]; used?: string[] };

const load = (db: Db, sid: string): Live => {
  const raw = JSON.parse(getState(db, sid).placement || "{}") as Partial<Live>;
  return raw.rounds ? raw as Live : newPlacement();
};

export function placementRoundFor(db: Db, bank: FBank, sid: string) {
  const s = load(db, sid);
  if (!s.keys?.length) {
    const used = new Set(s.used ?? []);
    s.keys = placementRound(bank, s.stage, used).map((i) => i.key);
    s.used = [...used];
    setState(db, sid, { placement: JSON.stringify(s) });
  }
  const items = s.keys.map((k) => bank.item(k)).filter((i) => i !== undefined);
  return { stage: s.stage, stageName: stageName(s.stage), round: s.rounds.length + 1, items: items.map(toPublic) };
}

export function answerPlacement(db: Db, bank: FBank, sid: string, answers: unknown) {
  const s = load(db, sid);
  const keys = new Set(s.keys ?? []);
  let scored = scoreAnswers(bank, answers).filter((x) => keys.has(x.key));
  if (demoFlags.lenientKeys && !scored.length) {
    // Hosted demo replay: this server picked other questions than the ones answered.
    scored = scoreAnswers(bank, answers).filter((x) => x.item.stage === s.stage).slice(0, PLACEMENT.size);
  }
  storeAnswers(db, sid, "placement", scored, answers);
  for (const x of scored) {
    if (x.code) s.codes[x.code] = (s.codes[x.code] ?? 0) + 1;
    if (!x.correct && !x.item.topic.startsWith("rush-")) s.missed.push(x.item.topic);
  }
  const correct = scored.filter((x) => x.correct).length;
  const next = placementNext(s, correct);
  const state: Live = { ...next.state, keys: [], used: s.used };
  setState(db, sid, { placement: JSON.stringify(state) });
  if (next.placed === null) return { done: false, correct, stage: state.stage, stageName: stageName(state.stage) };
  return { done: true, correct, ...finishPlacement(db, bank, sid, next.placed, state) };
}

/** Stage chosen: earlier topics go to spaced review (soon), named gaps become Foundation missions, rank is combined. */
export function finishPlacement(db: Db, bank: FBank, sid: string, stage: number, s: PlacementState) {
  const today = todayLocal();
  const flagged = new Set(s.missed);
  for (const [code, n] of Object.entries(s.codes)) {
    if (n < 2) continue;
    for (const t of bank.topics) if (t.stage < stage && t.mistakes[code]) flagged.add(t.id);
  }
  const missions: string[] = [];
  for (const t of bank.topics.filter((x) => x.stage < stage)) {
    const row = topicRow(db, sid, t.id);
    if (flagged.has(t.id) && missions.length < 4) {
      missions.push(t.title);
      saveTopic(db, { ...row, state: "learning", gate_level: 2, mission: 1, started: today, updated: today });
    } else if (row.state === "new") {
      saveTopic(db, { ...row, state: "mastered", box: 1, due: addDays(today, 3), updated: today });
    }
  }
  setState(db, sid, { placed: 1, stage, placement: JSON.stringify(s) });
  const p = getProgress(db, sid);
  const fresh = countAttempts(db, sid) === 0;
  if (fresh) {
    for (let r = 1; r < p.level; r++) addPart(db, sid, r, "reading", "placement", today);
    const rank = combineRank(p.level, stage, MAX_LEVEL);
    updateProgress(db, sid, { level: rank });
  }
  for (let r = 1; r < Math.min(stage, MAX_LEVEL + 1); r++) addPart(db, sid, r, "grammar", "placement", today);
  const level = getProgress(db, sid).level;
  return { stage, stageName: stageName(stage), rank: level, rankName: levelMeta(level).name, main: mainLevelOf(db, sid), missions };
}

export function resetGrammarPlacement(db: Db, sid: string): void {
  setState(db, sid, { placed: 0, placement: "{}" });
}
