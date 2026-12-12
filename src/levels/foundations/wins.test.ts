import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../../db/connection.ts";
import { upsertStudent } from "../../features/students/repo.ts";
import { loadBanks } from "../grammar/bank.ts";
import { getProgress, updateProgress } from "../repo.ts";
import { applyEvent } from "./apply.ts";
import { loadFoundations } from "./bank.ts";
import { answerOf } from "./grade.ts";
import { grammarHome, topicPack } from "./home.ts";
import { finishPlacement } from "./placement.ts";
import { newPlacement } from "./rules.ts";

const bank = loadFoundations(loadBanks());

describe("medal counts", () => {
  it("count only the student's own passes, not topics credited by placement", () => {
    const db = openDatabase(":memory:");
    upsertStudent(db, { id: "w1", name: "w1", section: "7-A", pin: "1234" });
    getProgress(db, "w1");
    updateProgress(db, "w1", { placed: 1, level: 1 });
    finishPlacement(db, bank, "w1", 1, newPlacement());
    assert.deepEqual(grammarHome(db, bank, "w1").wins, { drills: 0, topics: 0, levels: 0 });
    const t = bank.stageTopics(1)[0]!;
    const pack = topicPack(db, bank, "w1", t.id)!;
    const answers = pack.gates[1]![0]!.map((i) => ({ key: i.key, r: answerOf(bank.item(i.key)!), ms: 4000 }));
    assert.equal(applyEvent(db, bank, "w1", { eid: "w-1", kind: "gate", topic: t.id, level: 1, answers }).passed, true);
    assert.equal(grammarHome(db, bank, "w1").wins.drills, 1);
  });
});
