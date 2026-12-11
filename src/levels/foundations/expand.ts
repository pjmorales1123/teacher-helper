// Expands a topic's templates and fixed items into keyed instances.
import type { Instance, ItemBody, Template, Topic } from "./types.ts";

const SLOT = /\{([a-zA-Z0-9_]+)\}/g;

function fill(value: unknown, vars: Record<string, string>): unknown {
  if (typeof value === "string") return value.replace(SLOT, (all, k: string) => (k in vars ? vars[k]! : all));
  if (Array.isArray(value)) return value.map((v) => fill(v, vars));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v, vars)]));
  }
  return value;
}

/** Placeholders left after filling (an author error the validator reports). */
export function unfilled(item: unknown): string[] {
  return [...JSON.stringify(item).matchAll(SLOT)].map((m) => m[1]!);
}

export function expandTemplate(topic: Topic, t: Template): Instance[] {
  const { vars, id, level, pool, ...body } = t;
  const sets = vars && vars.length ? vars : [{}];
  return sets.map((v, i) => ({
    ...(fill(body, v) as ItemBody), key: `${topic.id}/${id}/${i}`, topic: topic.id, stage: topic.stage, level, pool, template: id,
  }));
}

function fixed(topic: Topic, part: "lesson" | "story", tag: string, items: ItemBody[]): Instance[] {
  return items.map((it, i) => ({ ...it, key: `${topic.id}/${tag}/${i}`, topic: topic.id, stage: topic.stage, level: 0, pool: part, template: tag }));
}

/** Every instance of a topic: lesson checks, story questions, story grammar items, then template instances. */
export function expandTopic(topic: Topic): Instance[] {
  return [
    ...fixed(topic, "lesson", "check", topic.lesson.check),
    ...fixed(topic, "story", "read", topic.story.questions),
    ...fixed(topic, "story", "sg", topic.story.grammar),
    ...topic.templates.flatMap((t) => expandTemplate(topic, t)),
  ];
}
