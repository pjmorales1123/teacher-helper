import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadBanks } from "../grammar/bank.ts";
import { loadFoundations } from "./bank.ts";
import { answerOf, gradeItem } from "./grade.ts";

describe("device grader", () => {
  it("grades every item exactly like the server (web/js/student/foundations/grade.js)", async () => {
    const web = await import(new URL("../../web/js/student/foundations/grade.js", import.meta.url).href) as { gradeItem: typeof gradeItem };
    const bank = loadFoundations(loadBanks());
    for (const t of bank.topics) for (const i of bank.items(t.id)) {
      const tries: unknown[] = [answerOf(i), ...(i.choices ?? []).map((c) => c.t), ...(i.wrongs ?? []).map((c) => c.t), "", "x"];
      for (const r of tries) assert.deepEqual(web.gradeItem(i, r), gradeItem(i, r), `${i.key} ${JSON.stringify(r)}`);
    }
  });
});
