// Renders one drill-bank item for the teacher: kind, thinking level, prompt, the right answer and why each wrong one is wrong.
import { h } from "../../ui.js";

/** Mistake codes any topic may use (same text as the server's GLOBAL_MISTAKES). */
const GENERAL = {
  overcorrect: "That sentence was already right. Read it once more before you change anything.",
  "missed-error": "There is a mistake in that sentence. Check the word the rule is about.",
  "word-order": "Start with who or what the sentence is about, then the verb.",
};

/** Text with *stars* around a word shows that word in bold. */
export function emph(text) {
  return String(text ?? "").split(/(\*[^*]+\*)/).map((p) => (p.startsWith("*") && p.endsWith("*") && p.length > 2 ? h("strong", {}, p.slice(1, -1)) : p));
}

function choiceList(list, mistakes) {
  const say = (m) => (m ? mistakes[m]?.say ?? GENERAL[m] ?? m : "");
  return h("ul", { class: "fchoices" }, ...(list ?? []).map((c) => (c.ok
    ? h("li", { class: "ok" }, "✓ ", c.t)
    : h("li", { class: "bad" }, "✗ ", c.t, c.m && h("div", { class: "muted small", title: `Mistake code: ${c.m}` }, `Student is told: ${say(c.m)}`)))));
}

function body(it, mistakes) {
  switch (it.type) {
    case "mc": return choiceList(it.choices, mistakes);
    case "short": return h("div", {},
      h("div", { class: "small" }, "Accepted answers: ", h("strong", {}, (it.accept ?? []).join("  |  ")), it.strict ? " (exact: capitals and end mark count)" : ""),
      it.wrongs?.length ? [h("div", { class: "small muted" }, "Known wrong answers:"), choiceList(it.wrongs, mistakes)] : null);
    case "tap": return h("div", {},
      h("div", { class: "small" }, "Sentence: ", ...String(it.text ?? "").split(/(\s+)/).map((w) => (w.replace(/[.,!?;:"]/g, "") === it.answer ? h("mark", {}, w) : w))),
      h("div", { class: "small" }, "Tap: ", h("strong", {}, it.answer)),
      it.wrongs?.length ? choiceList(it.wrongs, mistakes) : null);
    case "order": return h("div", { class: "small" }, "Right order: ", h("strong", {}, (it.words ?? []).join(" ")),
      ...(it.alt ?? []).map((a) => h("div", { class: "muted" }, "Also accepted: ", a.join(" "))));
    case "sort": return h("div", { class: "fsort" }, ...(it.groups ?? []).map((g, i) => h("div", { class: "small" },
      h("strong", {}, `${g}: `), ...(it.cards ?? []).filter((c) => c.g === i).map((c) => h("span", { class: "fchip new" }, c.t)))));
    case "why": return h("div", {}, h("div", { class: "small muted" }, "Answer:"), choiceList(it.choices, mistakes),
      h("div", { class: "small muted" }, "Reason:"), choiceList(it.reasons, mistakes));
    default: return h("pre", { class: "small" }, JSON.stringify(it, null, 1));
  }
}

export function itemEl(it, mistakes) {
  return h("li", { class: "fitem" },
    h("div", { class: "row small" }, h("span", { class: "fchip learning" }, it.kindLabel ?? it.kind), it.bloom && h("span", { class: "muted" }, it.bloom),
      h("span", { class: "muted right" }, it.key)),
    h("div", { class: "fprompt" }, it.prompt),
    body(it, mistakes),
    it.why && h("div", { class: "small fwhy" }, h("strong", {}, "Shown after answering: "), it.why));
}
