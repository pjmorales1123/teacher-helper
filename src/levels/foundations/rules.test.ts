import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadBanks } from "../grammar/bank.ts";
import { loadFoundations } from "./bank.ts";
import { answerOf, gradeItem, norm } from "./grade.ts";
import type { TopicRow } from "./repo.ts";
import { combineRank, gateStep, mixedStep, newPlacement, placementNext, reviewStep, storyStep } from "./rules.ts";

const row = (p: Partial<TopicRow> = {}): TopicRow => ({ student_id: "s", topic: "t", state: "new", gate_level: 1, gate_misses: 0, passes: 0, nohint: 0, box: 0, due: null,
  review_misses: 0, last_miss: null, mission: 0, assigned: 0, started: null, updated: null, ...p });
const D = "2026-12-11";

describe("grammar bank", () => {
  const bank = loadFoundations(loadBanks());
  it("loads 23 topics across stages 0-2, story items and Rush placement items", () => {
    assert.equal(bank.topics.length, 23);
    assert.ok(bank.stageTopics(0).length && bank.stageTopics(1).length && bank.stageTopics(2).length);
    assert.equal(bank.rush(4).length, 40);
    assert.ok(Object.keys(bank.storyItems).length >= 12);
  });
  it("every item is right when given its own answer, and a wrong choice carries a mistake code", () => {
    for (const t of bank.topics) for (const i of bank.items(t.id)) {
      assert.equal(gradeItem(i, answerOf(i)).correct, true, i.key);
      const wrong = i.choices?.find((c) => !c.ok);
      if (i.type === "mc" && wrong) assert.equal(gradeItem(i, wrong.t).correct, false, i.key);
    }
  });
  it("ignores case, commas and the end mark unless strict", () => {
    assert.equal(norm("She walks, to school."), "she walks to school");
    assert.equal(norm("She walks.", true), "She walks.");
  });
});

describe("topic flow", () => {
  it("passes a drill level on 4 of 5 and flags stuck after two misses", () => {
    let s = gateStep(row(), 1, 4, D);
    assert.equal(s.row.gate_level, 2);
    s = gateStep(s.row, 2, 3, D);
    assert.equal(s.stuck, false);
    s = gateStep(s.row, 2, 2, D);
    assert.equal(s.stuck, true);
    s = gateStep(gateStep(s.row, 2, 5, D).row, 3, 4, D);
    assert.equal(s.row.state, "story");
  });
  it("masters after the story pass and two passes with no tip, then reviews 1, 3, 7 days", () => {
    let r = storyStep(row({ state: "story", gate_level: 4 }), 3, 3, D).row;
    assert.equal(r.state, "practice");
    r = mixedStep(r, 3, 3, D).row;
    const m = mixedStep(r, 2, 3, D);
    assert.equal(m.mastered, true);
    assert.equal(m.row.due, "2026-12-12");
    const r2 = reviewStep(m.row, true, D);
    assert.equal(r2.due, "2026-12-14");
    const miss = reviewStep(reviewStep(r2, false, D), false, D);
    assert.equal(miss.state, "shaky");
    assert.equal(gateStep(miss, 2, 4, D).row.state, "mastered");
  });
  it("a mission goes straight back to review after its drills", () => {
    const s = gateStep(row({ state: "learning", gate_level: 3, mission: 1 }), 3, 5, D);
    assert.equal(s.row.state, "mastered");
  });
});

describe("placement and rank", () => {
  it("goes up on 3 of 4 and places at the highest stage passed", () => {
    let p = placementNext(newPlacement(), 4);
    assert.equal(p.state.stage, 3);
    p = placementNext(p.state, 1);
    assert.equal(p.placed, 2);
  });
  it("drops to confirm when the first round is missed", () => {
    let p = placementNext(newPlacement(), 1);
    assert.equal(p.state.stage, 1);
    p = placementNext(p.state, 1);
    p = placementNext(p.state, 0);
    assert.equal(p.placed, 0);
  });
  it("combines: the lower result, at most one rank below the higher", () => {
    assert.equal(combineRank(4, 1, 6), 3);
    assert.equal(combineRank(2, 2, 6), 2);
    assert.equal(combineRank(1, 0, 6), 1);
    assert.equal(combineRank(1, 3, 6), 2);
  });
});
