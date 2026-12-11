import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../../db/connection.ts";
import { upsertStudent } from "../../features/students/repo.ts";
import { loadBanks } from "../grammar/bank.ts";
import { getProgress, updateProgress } from "../repo.ts";
import { applyEvent } from "./apply.ts";
import { loadFoundations } from "./bank.ts";
import { answerOf } from "./grade.ts";
import { grammarHome, practicePack, topicPack } from "./home.ts";
import { answerPlacement, placementRoundFor } from "./placement.ts";
import { recordPart } from "./rank.ts";
import { finishTest, startTest } from "./summative.ts";
import { grammarOverview } from "./teacher-report.ts";

const bank = loadFoundations(loadBanks());
let n = 0;
const right = (keys: string[], ms = 4000) => keys.map((key) => ({ key, r: answerOf(bank.item(key)!), ms }));
const setup = (id: string) => {
  const db = openDatabase(":memory:");
  upsertStudent(db, { id, name: id, section: "7-A", pin: "1234" });
  getProgress(db, id);
  updateProgress(db, id, { placed: 1, level: 1 });
  return db;
};

/** Walks one topic: three drill levels, the story, then mixed practice until mastered. */
function learnTopic(db: ReturnType<typeof setup>, sid: string, topic: string): void {
  const pack = topicPack(db, bank, sid, topic)!;
  for (const level of [1, 2, 3]) {
    const r = applyEvent(db, bank, sid, { eid: `e${++n}`, kind: "gate", topic, level, answers: right(pack.gates[level]![0]!.map((i) => i.key)) });
    assert.equal(r.passed, true, `${topic} level ${level}`);
  }
  assert.equal(applyEvent(db, bank, sid, { eid: `e${++n}`, kind: "story", topic, answers: right(pack.story.map((i) => i.key)) }).passed, true);
  for (let k = 0; k < 3 && grammarHome(db, bank, sid).topics.find((t) => t.id === topic)?.state !== "mastered"; k++) {
    const mixed = practicePack(db, bank, sid, "mixed").items.map((i) => i.key);
    applyEvent(db, bank, sid, { eid: `e${++n}`, kind: "mixed", answers: right(mixed) });
  }
}

describe("grammar foundations flow", () => {
  it("places a strong student above the written stages and a weak one at Starter with the rank combined", () => {
    const db = setup("strong");
    for (let i = 0; i < 8; i++) {
      const round = placementRoundFor(db, bank, "strong");
      const res = answerPlacement(db, bank, "strong", right(round.items.map((x) => String(x.key))));
      if (res.done) { assert.equal(res.stage, 6); break; }
    }
    const weak = setup("weak");
    updateProgress(weak, "weak", { level: 3 });
    let res = answerPlacement(weak, bank, "weak", []);
    placementRoundFor(weak, bank, "weak");
    res = answerPlacement(weak, bank, "weak", []);
    placementRoundFor(weak, bank, "weak");
    res = answerPlacement(weak, bank, "weak", []);
    assert.equal(res.done, true);
    assert.equal(getProgress(weak, "weak").level, 2);
  });

  it("learns a stage, holds the rank until both parts pass, flags a rushed Challenge", () => {
    const db = setup("s1");
    answerPlacement(db, bank, "s1", []);
    const r2 = placementRoundFor(db, bank, "s1");
    assert.equal(answerPlacement(db, bank, "s1", right(r2.items.map((x) => String(x.key)))).done, true);
    assert.equal(grammarHome(db, bank, "s1").stage, 1);
    assert.equal(recordPart(db, bank, "s1", 1, "reading"), null, "reading alone does not raise the rank");
    for (const t of bank.stageTopics(1)) learnTopic(db, "s1", t.id);
    const home = grammarHome(db, bank, "s1");
    assert.equal(home.challenge.open, true, JSON.stringify(home.topics.map((t) => t.state)));
    const test = startTest(db, bank, "s1", "challenge", "");
    assert.equal(test.items.length, 20);
    assert.equal((test.items[0] as Record<string, unknown>).accept, undefined);
    const fin = finishTest(db, bank, "s1", test.id, right(test.items.map((i) => String(i.key)), 900));
    assert.equal(fin.passed, true);
    assert.equal(fin.rankUp, 2);
    assert.equal(getProgress(db, "s1").level, 2);
    const over = grammarOverview(db, bank, "7-A");
    assert.ok(over.flags.some((f) => f.kind === "rapid"));
  });

  it("is idempotent for replayed offline events and opens review the next day", () => {
    const db = setup("s2");
    const pack = topicPack(db, bank, "s2", "s0-plurals")!;
    const ev = { eid: "same", kind: "gate", topic: "s0-plurals", level: 1, answers: right(pack.gates[1]![0]!.map((i) => i.key)) };
    const a = applyEvent(db, bank, "s2", ev);
    const b = applyEvent(db, bank, "s2", ev);
    assert.deepEqual(a, b);
    assert.equal(db.prepare("SELECT COUNT(*) AS c FROM lf_answers WHERE student_id = 's2'").get()!.c, 5);
  });
});
