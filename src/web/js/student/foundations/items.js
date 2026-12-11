// Grammar Foundations item views. itemView(item, ready) -> { el, lock(), mark(given, correct) }.
// A view calls ready(response, how) when the response is complete (how "tap" = picked, "enter" = typed and Enter), or ready(null) when not.
import { h } from "../../ui.js";
import { okText, promptEl, shuffle, tx } from "./bits.js";
import { orderView, sortView, whyView } from "./items-build.js";

export { emph, okText, promptEl, shuffle, tx } from "./bits.js";

export function itemView(item, ready) {
  const make = { mc: mcView, short: shortView, tap: tapView, order: orderView, sort: sortView, why: whyView }[item.type] ?? mcView;
  return make(item, ready);
}

function mcView(item, ready) {
  let chosen = null;
  const buttons = shuffle(item.choices ?? []).map((c) => h("button", { type: "button", class: "lf-choice", "data-t": tx(c), onclick: (e) => {
    if (buttons.locked) return;
    chosen = tx(c);
    for (const b of buttons) b.classList.toggle("picked", b === e.currentTarget);
    ready(chosen, "tap");
  } }, tx(c)));
  const el = h("div", { class: "lf-item" }, promptEl(item), h("div", { class: "lf-choices" }, ...buttons));
  return {
    el,
    lock: () => { buttons.locked = true; buttons.forEach((b) => (b.disabled = true)); },
    mark: (given, correct) => buttons.forEach((b) => {
      if (b.dataset.t === okText(item.choices)) b.classList.add("correct");
      else if (b.dataset.t === given && !correct) b.classList.add("wrong");
    }),
  };
}

function shortView(item, ready) {
  const input = h("input", { type: "text", placeholder: "Type your answer", autocomplete: "off", autocapitalize: "off", spellcheck: "false",
    oninput: () => ready(input.value.trim() || null),
    onkeydown: (e) => { if (e.key === "Enter" && input.value.trim()) ready(input.value.trim(), "enter"); } });
  const el = h("div", { class: "lf-item" }, promptEl(item),
    item.strict ? h("p", { class: "muted small" }, "Careful: capital letters and the end mark count here.") : null, input);
  setTimeout(() => input.focus(), 50);
  return {
    el,
    lock: () => (input.disabled = true),
    mark: (_given, correct) => input.classList.add(correct ? "correct" : "wrong"),
  };
}

/** A word as the student taps it: outer punctuation and quote marks removed. */
export const bareWord = (w) => w.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, "").replace(/^'+|'+$/g, "");

function tapView(item, ready) {
  const words = String(item.text ?? "").split(/\s+/).filter(Boolean);
  const buttons = words.map((w) => h("button", { type: "button", class: "lf-word", "data-w": bareWord(w), onclick: (e) => {
    if (buttons.locked || !bareWord(w)) return;
    for (const b of buttons) b.classList.toggle("picked", b === e.currentTarget);
    ready(bareWord(w), "tap");
  } }, w));
  const el = h("div", { class: "lf-item" }, promptEl(item), h("div", { class: "lf-words" }, ...buttons));
  return {
    el,
    lock: () => { buttons.locked = true; buttons.forEach((b) => (b.disabled = true)); },
    mark: (given, correct) => buttons.forEach((b) => {
      if (item.answer && b.dataset.w.toLowerCase() === String(item.answer).toLowerCase()) b.classList.add("correct");
      else if (b.classList.contains("picked") && !correct) b.classList.add("wrong");
    }),
  };
}

/** A readable answer for feedback and test results. `ans` follows answerOf() in grade.js. */
export function formatAnswer(item, ans) {
  if (ans === null || ans === undefined) return "";
  if (item.type === "order") return Array.isArray(ans) ? ans.join(" ") : String(ans);
  if (item.type === "sort") return (item.cards ?? []).map((c, i) => `${tx(c)} → ${item.groups?.[ans[i]] ?? "?"}`).join(" · ");
  if (item.type === "why") return `${ans.a ?? ""} — because: ${ans.b ?? ""}`;
  return String(ans);
}

/** The targeted re-explanation for a mistake code (topic packs hold {say}, review/mixed packs hold "topic:code" strings). */
export function sayFor(mistakes, item, code) {
  if (!code || !mistakes) return null;
  const s = mistakes[`${item.topic}:${code}`] ?? mistakes[code];
  return typeof s === "string" ? s : s?.say ?? null;
}
