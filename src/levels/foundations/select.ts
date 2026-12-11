// Picks Grammar Foundations item sets: drill gates, mixed practice, spaced review, tests and placement rounds.
import { shuffle } from "../engine.ts";
import type { FBank } from "./bank.ts";
import { GATE } from "./meta.ts";
import type { TopicRow } from "./repo.ts";
import { CHALLENGE, CHECKPOINT, PLACEMENT } from "./rules.ts";
import type { Instance } from "./types.ts";

/** Unseen first, at most one item per template, and at least two drill kinds when the pool allows. */
export function pick(pool: Instance[], n: number, seen: Set<string>, used = new Set<string>()): Instance[] {
  const order = [...shuffle(pool.filter((i) => !seen.has(i.key))), ...shuffle(pool.filter((i) => seen.has(i.key)))];
  const out: Instance[] = [];
  const temps = new Set<string>();
  for (const pass of [0, 1]) {
    for (const i of order) {
      if (out.length >= n) break;
      if (used.has(i.key) || out.includes(i) || (pass === 0 && temps.has(i.template))) continue;
      out.push(i);
      temps.add(i.template);
    }
  }
  const kinds = new Set(out.map((i) => i.kind));
  if (kinds.size < 2 && out.length > 1) {
    const other = order.find((i) => !used.has(i.key) && !out.includes(i) && i.kind !== out[0]!.kind);
    if (other) out[out.length - 1] = other;
  }
  for (const i of out) used.add(i.key);
  return out;
}

/** Three sets of GATE.size for each drill level: the first try and two retries with new items. */
export function gateSets(bank: FBank, topic: string, seen: Set<string>): Record<number, Instance[][]> {
  const out: Record<number, Instance[][]> = {};
  for (let level = 1; level <= GATE.levels; level++) {
    const pool = bank.items(topic).filter((i) => i.pool === "drill" && i.level === level);
    const used = new Set<string>();
    out[level] = [0, 1, 2].map(() => pick(pool, GATE.size, seen, used));
  }
  return out;
}

const drillAt = (bank: FBank, topic: string, levels: number[]) => bank.items(topic).filter((i) => i.pool === "drill" && levels.includes(i.level));

/** Mixed practice: 3 items for each topic still earning passes (up to two), plus 2 from mastered topics. */
export function mixedSet(bank: FBank, rows: Map<string, TopicRow>, seen: Set<string>): Instance[] {
  const practising = [...rows.values()].filter((r) => r.state === "practice").slice(0, 2);
  if (!practising.length) return [];
  const used = new Set<string>();
  const items = practising.flatMap((r) => pick(drillAt(bank, r.topic, [2, 3]), 3, seen, used));
  const mastered = shuffle([...rows.values()].filter((r) => r.state === "mastered")).slice(0, 2);
  for (const r of mastered) items.push(...pick(drillAt(bank, r.topic, [2, 3]), 1, seen, used));
  return shuffle(items);
}

/** One fresh item per due topic, at most five a day. */
export function reviewSet(bank: FBank, rows: Map<string, TopicRow>, today: string, seen: Set<string>, max = 5): Instance[] {
  const due = [...rows.values()].filter((r) => (r.state === "mastered" || r.state === "shaky") && r.due && r.due <= today)
    .sort((a, b) => (a.due ?? "").localeCompare(b.due ?? "")).slice(0, max);
  const used = new Set<string>();
  return due.flatMap((r) => pick(drillAt(bank, r.topic, [2, 3]), 1, seen, used));
}

const testPool = (bank: FBank, stage: number) =>
  bank.stageTopics(stage).flatMap((t) => bank.items(t.id).filter((i) => i.pool === "challenge" || (i.pool === "drill" && i.level === 3)));

/** Stage Challenge: mostly this stage, some earlier stages, a typed fix last. */
export function challengeSet(bank: FBank, stage: number, seen: Set<string>): Instance[] {
  const used = new Set<string>();
  const cur = testPool(bank, stage);
  const typed = pick(cur.filter((i) => i.type === "short" && i.kind === "fix"), 1, seen, used);
  const perTopic = bank.stageTopics(stage).flatMap((t) => pick(cur.filter((i) => i.topic === t.id && i.type !== "short"), 1, seen, used));
  const rest = pick(cur.filter((i) => i.type !== "short"), CHALLENGE.current - perTopic.length - typed.length, seen, used);
  const earlier = Array.from({ length: stage }, (_, s) => testPool(bank, s)).flat();
  const back = pick(earlier.filter((i) => i.type !== "short"), CHALLENGE.size - CHALLENGE.current, seen, used);
  return [...shuffle([...perTopic, ...rest, ...back]), ...typed];
}

export function checkpointSet(bank: FBank, stage: number, seen: Set<string>): Instance[] {
  const used = new Set<string>();
  const pool = testPool(bank, stage).filter((i) => i.type !== "short");
  const one = bank.stageTopics(stage).flatMap((t) => pick(pool.filter((i) => i.topic === t.id), 1, seen, used));
  return shuffle([...one, ...pick(pool, CHECKPOINT.size - one.length, seen, used)]).slice(0, CHECKPOINT.size);
}

/** Four quick items from different topics; stages without written topics use Grammar Rush items. */
export function placementRound(bank: FBank, stage: number, used: Set<string>): Instance[] {
  const topics = shuffle(bank.stageTopics(stage));
  if (!topics.length) return pick(bank.rush(stage), PLACEMENT.size, new Set(), used);
  const fit = (t: string) => drillAt(bank, t, [2, 3]).filter((i) => i.type === "mc" || i.type === "tap");
  const out = topics.slice(0, PLACEMENT.size).flatMap((t) => pick(fit(t.id), 1, new Set(), used));
  if (out.length < PLACEMENT.size) out.push(...pick(topics.flatMap((t) => fit(t.id)), PLACEMENT.size - out.length, new Set(), used));
  return out;
}

/** What the student's device may see for a server-graded test: no answers, no mistake codes. */
export function toPublic(i: Instance): Record<string, unknown> {
  const base: Record<string, unknown> = { key: i.key, kind: i.kind, type: i.type, prompt: i.prompt };
  if (i.type === "mc") base.choices = shuffle((i.choices ?? []).map((c) => c.t));
  if (i.type === "why") Object.assign(base, { choices: shuffle((i.choices ?? []).map((c) => c.t)), reasons: shuffle((i.reasons ?? []).map((c) => c.t)) });
  if (i.type === "tap") base.text = i.text;
  if (i.type === "order") base.words = shuffle(i.words ?? []);
  if (i.type === "sort") Object.assign(base, { groups: i.groups, cards: (i.cards ?? []).map((c) => ({ t: c.t })) });
  return base;
}
