// Checks a Grammar Foundations topic file. Returns a list of problems (empty = valid).
import { expandTopic, unfilled } from "./expand.ts";
import { DRILL_KINDS, GLOBAL_MISTAKES, MIN_CHALLENGE, MIN_PER_LEVEL, kindDef } from "./meta.ts";
import type { Choice, Instance, Topic } from "./types.ts";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
export const tokens = (s: string): string[] => s.split(/\s+/).map((w) => w.replace(/^[^\w']+|[^\w']+$/g, "")).filter(Boolean);
const STORY_WORDS: Record<number, [number, number]> = { 0: [50, 100], 1: [80, 140], 2: [120, 180], 3: [160, 220] };

function checkChoices(where: string, list: Choice[] | undefined, codes: Set<string>, out: string[], needOk = true): void {
  if (!Array.isArray(list) || list.length < 2 || list.length > 4) { out.push(`${where}: needs 2 to 4 choices`); return; }
  const oks = list.filter((c) => c.ok).length;
  if (needOk && oks !== 1) out.push(`${where}: exactly one choice must have "ok": true (has ${oks})`);
  const texts = list.map((c) => c.t.trim().toLowerCase());
  if (new Set(texts).size !== texts.length) out.push(`${where}: choices must be different`);
  for (const c of list) {
    if (typeof c.t !== "string" || !c.t.trim()) out.push(`${where}: empty choice text`);
    if (!c.ok && !c.m) out.push(`${where}: wrong choice "${c.t}" needs a mistake code "m"`);
    if (c.m && !codes.has(c.m)) out.push(`${where}: mistake code "${c.m}" is not defined in "mistakes"`);
  }
}

function checkItem(it: Instance, codes: Set<string>, out: string[]): void {
  const w = `item ${it.key}`;
  const kd = kindDef(it.kind);
  if (!kd) { out.push(`${w}: unknown kind "${it.kind}" (use ${DRILL_KINDS.map((k) => k.id).join(", ")})`); return; }
  if (!kd.types.includes(it.type)) out.push(`${w}: kind "${it.kind}" must use type ${kd.types.join(" or ")}, not "${it.type}"`);
  if (!it.prompt?.trim()) out.push(`${w}: missing prompt`);
  if (!it.why?.trim()) out.push(`${w}: missing why`);
  const left = unfilled(it);
  if (left.length) out.push(`${w}: unfilled slots {${left.join("}, {")}}`);
  if (it.type === "mc") checkChoices(w, it.choices, codes, out);
  if (it.type === "why") { checkChoices(w, it.choices, codes, out); checkChoices(`${w} reasons`, it.reasons, codes, out); }
  if (it.type === "short") {
    if (!it.accept?.length) out.push(`${w}: short answer needs "accept"`);
    if (it.wrongs) checkChoices(`${w} wrongs`, it.wrongs.length >= 2 ? it.wrongs : [...it.wrongs, { t: "\u0000", ok: true }], codes, out, false);
  }
  if (it.type === "order" && (!it.words || it.words.length < 3 || it.words.length > 10)) out.push(`${w}: order needs 3 to 10 words`);
  if (it.type === "tap") {
    if (!it.text || !it.answer) out.push(`${w}: tap needs "text" and "answer"`);
    else if (tokens(it.text).filter((t) => t === it.answer).length !== 1) out.push(`${w}: tap answer "${it.answer}" must appear exactly once as a word in text`);
    for (const c of it.wrongs ?? []) if (c.m && !codes.has(c.m)) out.push(`${w}: mistake code "${c.m}" not defined`);
  }
  if (it.type === "sort") {
    if (!it.groups || it.groups.length !== 2) out.push(`${w}: sort needs exactly 2 groups`);
    if (!it.cards || it.cards.length < 4 || it.cards.length > 6) out.push(`${w}: sort needs 4 to 6 cards`);
    else if (!it.cards.every((c) => c.g === 0 || c.g === 1)) out.push(`${w}: sort card "g" must be 0 or 1`);
  }
}

export function validateTopic(t: Topic, file = t.id): string[] {
  const out: string[] = [];
  const p = (m: string) => out.push(`${file}: ${m}`);
  if (!/^s\d-[a-z0-9-]+$/.test(t.id ?? "")) p(`id must look like "s1-present-s"`);
  if (!Number.isInteger(t.stage) || t.stage < 0 || t.stage > 6 || !t.id?.startsWith(`s${t.stage}-`)) p("stage must be 0-6 and match the id prefix");
  for (const k of ["title", "deped"] as const) if (!t[k]?.trim()) p(`missing ${k}`);
  if (!t.story?.text) p("missing story");
  else {
    const [lo, hi] = STORY_WORDS[t.stage] ?? [100, 400];
    const n = words(t.story.text);
    if (n < lo || n > hi) p(`story is ${n} words; stage ${t.stage} wants ${lo}-${hi}`);
    if (t.story.questions?.length !== 2) p("story needs exactly 2 reading questions");
    if (!t.story.grammar || t.story.grammar.length < 2 || t.story.grammar.length > 3) p("story needs 2 or 3 grammar items");
  }
  const l = t.lesson;
  if (!l?.rule || !l.filipino || !l.pair?.right || !l.pair?.wrong || !l.pair?.note) p("lesson needs rule, filipino and pair {right, wrong, note}");
  if (!l?.examples || l.examples.length < 3 || l.examples.length > 4) p("lesson needs 3 or 4 examples");
  if (l?.check?.length !== 2) p("lesson needs exactly 2 check items");
  const codes = new Set([...Object.keys(t.mistakes ?? {}), ...Object.keys(GLOBAL_MISTAKES)]);
  for (const [code, m] of Object.entries(t.mistakes ?? {})) {
    if (!/^[a-z0-9-]+$/.test(code)) p(`mistake code "${code}" must be lowercase-with-dashes`);
    if (!m?.say?.trim() || !Number.isInteger(m.stage) || m.stage > t.stage) p(`mistake "${code}" needs "say" and a "stage" no higher than ${t.stage}`);
  }
  const ids = new Set<string>();
  for (const tp of t.templates ?? []) {
    if (ids.has(tp.id)) p(`duplicate template id ${tp.id}`);
    ids.add(tp.id);
    if (![1, 2, 3].includes(tp.level)) p(`template ${tp.id}: level must be 1, 2 or 3`);
    if (tp.pool !== "drill" && tp.pool !== "challenge") p(`template ${tp.id}: pool must be drill or challenge`);
  }
  let all: Instance[] = [];
  try { all = expandTopic(t); } catch (e) { p(`could not expand: ${(e as Error).message}`); }
  for (const it of all) checkItem(it, codes, out);
  const seen = new Map<string, string>();
  for (const it of all) {
    const sig = JSON.stringify([it.prompt, it.text, it.choices?.map((c) => c.t), it.words]);
    if (seen.has(sig)) p(`items ${seen.get(sig)} and ${it.key} are identical`);
    seen.set(sig, it.key);
  }
  for (const lv of [1, 2, 3]) {
    const items = all.filter((i) => i.pool === "drill" && i.level === lv);
    const kinds = new Set(items.map((i) => i.kind));
    if (items.length < MIN_PER_LEVEL) p(`gate level ${lv} has ${items.length} drill items; needs ${MIN_PER_LEVEL}+`);
    if (kinds.size < 2) p(`gate level ${lv} uses ${kinds.size} drill kind(s); needs 2+`);
  }
  const ch = all.filter((i) => i.pool === "challenge").length;
  if (ch < MIN_CHALLENGE) p(`challenge pool has ${ch} items; needs ${MIN_CHALLENGE}+`);
  if (!all.some((i) => i.pool === "drill" && i.level === 2 && i.type === "mc")) p("level 2 needs multiple-choice items (placement draws from them)");
  return out;
}
