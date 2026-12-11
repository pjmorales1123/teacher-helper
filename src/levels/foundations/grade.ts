// Grades one Grammar Foundations instance. Mirrored in the browser by web/js/student/foundations/grade.js.
import type { Choice, Graded, ItemBody } from "./types.ts";

export function norm(s: unknown, strict = false): string {
  let v = String(s ?? "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
  if (strict) return v;
  v = v.toLowerCase().replace(/,/g, "").replace(/\s+([.!?])/g, "$1").replace(/[.!?]+$/, "");
  return v.replace(/\s+/g, " ").trim();
}

const pick = (list: Choice[] | undefined, text: unknown, strict = false): Choice | undefined =>
  list?.find((c) => norm(c.t, strict) === norm(text, strict));

/** Response shapes: mc/short/tap = string, order = string[], sort = number[] (group per card), why = { a, b }. */
export function gradeItem(it: ItemBody, r: unknown): Graded {
  switch (it.type) {
    case "mc": {
      const c = pick(it.choices, r, true) ?? pick(it.choices, r);
      return { correct: Boolean(c?.ok), code: c && !c.ok ? (c.m ?? null) : null };
    }
    case "short": {
      const ok = it.accept?.some((a) => norm(a, it.strict) === norm(r, it.strict) && norm(r, true) !== "") ?? false;
      return { correct: ok, code: ok ? null : (pick(it.wrongs, r)?.m ?? null) };
    }
    case "tap": {
      const ok = norm(r) === norm(it.answer);
      return { correct: ok, code: ok ? null : (pick(it.wrongs, r)?.m ?? "missed-error") };
    }
    case "order": {
      const given = norm(Array.isArray(r) ? r.join(" ") : r);
      const ok = [it.words ?? [], ...(it.alt ?? [])].some((w) => norm(w.join(" ")) === given);
      return { correct: ok, code: ok ? null : "word-order" };
    }
    case "sort": {
      const ok = Array.isArray(r) && (it.cards ?? []).every((c, i) => Number(r[i]) === c.g);
      return { correct: ok, code: null };
    }
    case "why": {
      const o = (r ?? {}) as { a?: unknown; b?: unknown };
      const a = pick(it.choices, o.a, true) ?? pick(it.choices, o.a);
      const b = pick(it.reasons, o.b, true) ?? pick(it.reasons, o.b);
      if (!a?.ok) return { correct: false, code: a?.m ?? null };
      return { correct: Boolean(b?.ok), code: b?.ok ? null : (b?.m ?? null) };
    }
    default:
      return { correct: false, code: null };
  }
}

/** The answer to show after a miss. */
export function answerOf(it: ItemBody): unknown {
  if (it.type === "mc") return it.choices?.find((c) => c.ok)?.t;
  if (it.type === "short") return it.accept?.[0];
  if (it.type === "tap") return it.answer;
  if (it.type === "order") return it.words;
  if (it.type === "sort") return it.cards?.map((c) => c.g);
  if (it.type === "why") return { a: it.choices?.find((c) => c.ok)?.t, b: it.reasons?.find((c) => c.ok)?.t };
  return null;
}
