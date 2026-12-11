// The drill bank as the teacher sees it: every topic, its counts, and an approve switch (topics start as AI drafts).
import type { Db } from "../../db/connection.ts";
import type { FBank } from "./bank.ts";
import { kindDef, stageName } from "./meta.ts";

export function topicStatus(db: Db, bank: FBank, id: string): string {
  const row = db.prepare("SELECT status FROM lf_topic_review WHERE topic = ?").get(id) as { status: string } | undefined;
  return row?.status ?? bank.topic(id)?.status ?? "ai-draft";
}

export function setTopicStatus(db: Db, id: string, status: string): void {
  db.prepare("INSERT INTO lf_topic_review (topic, status) VALUES (?, ?) ON CONFLICT(topic) DO UPDATE SET status = excluded.status, reviewed_at = datetime('now')").run(id, status);
}

export function bankList(db: Db, bank: FBank) {
  return bank.topics.map((t) => {
    const items = bank.items(t.id);
    const count = (f: (i: (typeof items)[number]) => boolean) => items.filter(f).length;
    return {
      id: t.id, title: t.title, stage: t.stage, stageName: stageName(t.stage), deped: t.deped, status: topicStatus(db, bank, t.id),
      levels: [1, 2, 3].map((l) => count((i) => i.pool === "drill" && i.level === l)), challenge: count((i) => i.pool === "challenge"), total: items.length,
      kinds: [...new Set(items.map((i) => i.kind))].map((k) => kindDef(k)?.label ?? k),
    };
  });
}

export function bankTopic(db: Db, bank: FBank, id: string) {
  const t = bank.topic(id);
  if (!t) return null;
  return {
    id: t.id, title: t.title, stage: t.stage, stageName: stageName(t.stage), deped: t.deped, status: topicStatus(db, bank, t.id),
    story: t.story, lesson: t.lesson, mistakes: t.mistakes,
    items: bank.items(t.id).map((i) => ({ ...i, kindLabel: kindDef(i.kind)?.label ?? i.kind, bloom: kindDef(i.kind)?.bloom ?? "" })),
  };
}
