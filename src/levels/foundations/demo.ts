// Demo progress for DEMO=1: four demo students with grammar work, mistakes and one flag; two left fresh to try placement.
import type { Db } from "../../db/connection.ts";
import { getProgress, updateProgress } from "../repo.ts";
import { applyEvent } from "./apply.ts";
import type { FBank } from "./bank.ts";
import { answerOf } from "./grade.ts";
import { topicPack } from "./home.ts";
import { finishPlacement } from "./placement.ts";
import { addFlag } from "./repo.ts";
import { newPlacement } from "./rules.ts";
import type { Instance } from "./types.ts";

const wrongOf = (i: Instance): unknown => i.choices?.find((c) => !c.ok)?.t ?? i.wrongs?.[0]?.t ?? "?";

export function seedFoundationsDemo(db: Db, bank: FBank): void {
  const plan: [string, number, number][] = [["DEMO-03", 1, 0.95], ["DEMO-04", 1, 0.6], ["DEMO-05", 0, 0.8], ["DEMO-06", 2, 0.4]];
  let n = 0;
  for (const [sid, stage, skill] of plan) {
    getProgress(db, sid);
    updateProgress(db, sid, { placed: 1, level: Math.max(1, stage) });
    finishPlacement(db, bank, sid, stage, newPlacement());
    for (const t of bank.stageTopics(stage).slice(0, 3)) {
      const pack = topicPack(db, bank, sid, t.id)!;
      for (const level of [1, 2, 3]) {
        for (const set of pack.gates[level] ?? []) {
          const answers = set.map((i, k) => ({ key: i.key, r: (k + n) % 10 < skill * 10 ? answerOf(i) : wrongOf(i), ms: 3000 + k * 700 }));
          n++;
          if (applyEvent(db, bank, sid, { eid: `demo-${n}`, kind: "gate", topic: t.id, level, answers }).passed) break;
        }
      }
    }
  }
  addFlag(db, "DEMO-05", "rapid", "Demo flag: 6 of 8 answers in a drill came in under 2 seconds each.");
}
