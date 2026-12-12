import { test } from "node:test";
import assert from "node:assert/strict";
import { mainLevel, LEVEL_TITLES } from "./meta.ts";

test("one main level from rank and grammar stage", () => {
  assert.equal(mainLevel(1, 0).number, 1);
  assert.equal(mainLevel(1, 1).number, 2);
  assert.equal(mainLevel(2, 1).number, 3);
  assert.equal(mainLevel(6, 6).number, 7);
  assert.equal(mainLevel(6, 0).number, 7);
  assert.equal(mainLevel(1, 0).title, "Sentence basics");
  assert.equal(LEVEL_TITLES.length, 7);
});

test("main level never goes down as rank or stage rises", () => {
  for (let r = 1; r <= 6; r++) for (let s = 0; s <= 6; s++) {
    const n = mainLevel(r, s).number;
    if (s < 6) assert.ok(mainLevel(r, s + 1).number >= n);
    if (r < 6) assert.ok(mainLevel(r + 1, s).number >= n);
  }
});

test("the browser's level titles match the server's", async () => {
  const path = "../web/js/student/levels/level-titles.js";
  const web = (await import(path)) as { LEVEL_TITLES: string[] };
  assert.deepEqual(web.LEVEL_TITLES, [...LEVEL_TITLES]);
});
