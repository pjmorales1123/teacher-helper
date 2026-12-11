// Loads Grammar Foundations topics at startup (refusing a bad file), plus the grammar items that ride inside reading quests.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Banks } from "../grammar/bank.ts";
import type { Item, Quest } from "../types.ts";
import { expandTopic } from "./expand.ts";
import type { Choice, Instance, Topic } from "./types.ts";
import { validateTopic } from "./validate.ts";

export const FOUNDATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), "content");

export interface StoryItem { topic: string; kind: string; type: "mc"; prompt: string; choices: Choice[]; why: string }

export interface FBank {
  topics: Topic[];
  topic(id: string): Topic | undefined;
  stageTopics(stage: number): Topic[];
  item(key: string): Instance | undefined;
  items(topic: string): Instance[];
  rush(stage: number): Instance[]; // Grammar Rush items reused for placement above the written stages
  storyItems: Record<string, StoryItem[]>; // quest id -> grammar items merged into that reading quest
  approved: Set<string>;
}

export function loadFoundations(rushBanks?: Banks, dir = FOUNDATIONS_DIR): FBank {
  const topics: Topic[] = [];
  for (const sub of readdirSync(dir).filter((d) => /^s\d$/.test(d)).sort()) {
    for (const f of readdirSync(join(dir, sub)).filter((x) => x.endsWith(".json")).sort()) {
      const t = JSON.parse(readFileSync(join(dir, sub, f), "utf8")) as Topic;
      const errs = validateTopic(t, f);
      if (errs.length) throw new Error(`Grammar Foundations ${sub}/${f}: ${errs.slice(0, 5).join("; ")}`);
      topics.push(t);
    }
  }
  topics.sort((a, b) => a.stage - b.stage || a.order - b.order);
  const byKey = new Map<string, Instance>();
  const byTopic = new Map<string, Instance[]>();
  for (const t of topics) {
    const list = expandTopic(t);
    byTopic.set(t.id, list);
    for (const i of list) byKey.set(i.key, i);
  }
  const rushByStage = new Map<number, Instance[]>();
  for (const [tier, bank] of rushBanks ?? []) {
    const list = bank.items.map((g): Instance => ({
      key: `rush/${g.id}`, topic: `rush-${g.topic}`, stage: tier, level: 2, pool: "drill", template: g.id, kind: "choose", type: "mc",
      prompt: g.sentence, why: g.why, choices: g.choices.map((c, i) => (i === g.answer ? { t: c, ok: true } : { t: c })),
    }));
    rushByStage.set(tier, list);
    for (const i of list) byKey.set(i.key, i);
  }
  const sFile = join(dir, "story-items.json");
  const storyItems = existsSync(sFile) ? JSON.parse(readFileSync(sFile, "utf8")) as Record<string, StoryItem[]> : {};
  for (const [quest, list] of Object.entries(storyItems)) {
    list.forEach((it, n) => {
      const t = topics.find((x) => x.id === it.topic);
      if (!t) throw new Error(`Grammar Foundations story-items ${quest}: unknown topic ${it.topic}`);
      byKey.set(`quest/${quest}/g${n + 1}`, { ...it, key: `quest/${quest}/g${n + 1}`, stage: t.stage, level: 0, pool: "story", template: `q-${quest}` });
    });
  }
  return {
    topics, storyItems, approved: new Set(),
    topic: (id) => topics.find((t) => t.id === id),
    stageTopics: (s) => topics.filter((t) => t.stage === s),
    item: (k) => byKey.get(k),
    items: (id) => byTopic.get(id) ?? [],
    rush: (s) => rushByStage.get(s) ?? [],
  };
}

/** Reading quests gain their grammar items as plain mc items with skill "g:<topic>". */
export function withStoryItems(quests: Quest[], bank: FBank): Quest[] {
  return quests.map((q) => {
    const extra = bank.storyItems[q.id];
    if (!extra?.length) return q;
    const items: Item[] = extra.map((it, n) => ({
      id: `g${n + 1}`, type: "mc", skill: `g:${it.topic}`, prompt: it.prompt,
      choices: it.choices.map((c) => c.t), answer: it.choices.findIndex((c) => c.ok), why: it.why,
    }));
    return { ...q, items: [...q.items, ...items] };
  });
}
