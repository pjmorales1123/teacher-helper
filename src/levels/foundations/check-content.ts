// CLI: node src/levels/foundations/check-content.ts [file...]  (no args = every topic file)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expandTopic } from "./expand.ts";
import { validateTopic } from "./validate.ts";
import type { Topic } from "./types.ts";

const dir = join(fileURLToPath(new URL(".", import.meta.url)), "content");
const files = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync(dir).filter((d) => /^s\d$/.test(d)).flatMap((s) => readdirSync(join(dir, s)).filter((f) => f.endsWith(".json")).map((f) => join(dir, s, f)));
let bad = 0;
for (const f of files) {
  let t: Topic;
  try { t = JSON.parse(readFileSync(f, "utf8")) as Topic; } catch (e) { console.log(`${f}: invalid JSON: ${(e as Error).message}`); bad++; continue; }
  const errs = validateTopic(t, f.split("/").pop());
  if (errs.length) { bad++; for (const e of errs) console.log(e); continue; }
  const inst = expandTopic(t);
  const lv = [1, 2, 3].map((l) => inst.filter((i) => i.pool === "drill" && i.level === l).length);
  console.log(`OK ${t.id}: drill L1/L2/L3 = ${lv.join("/")}, challenge = ${inst.filter((i) => i.pool === "challenge").length}`);
}
process.exit(bad ? 1 : 0);
