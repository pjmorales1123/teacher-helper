// Plays a list of items one at a time. Practice: graded on the device with feedback after each item. Test: no feedback.
import { h } from "../../ui.js";
import { answerOf, gradeItem } from "./grade.js";
import { emph, formatAnswer, itemView, sayFor } from "./items.js";

const PRAISE = ["Nice!", "Correct!", "You got it!", "Sharp!", "Yes! That's it."];

/** Progress dots: one per item, coloured once answered. */
export function dotsEl(n) {
  const el = h("div", { class: "lf-dots" }, ...Array.from({ length: n }, () => h("i")));
  el.set = (i, cls) => { if (el.children[i]) el.children[i].className = cls; };
  return el;
}

/** The feedback box after a practice item. */
export function feedbackEl(item, given, graded, mistakes) {
  if (graded.correct) return h("div", { class: "feedback good" }, h("strong", {}, PRAISE[Math.floor(Math.random() * PRAISE.length)]), " ", emph(item.why));
  const say = sayFor(mistakes, item, graded.code);
  return h("div", { class: "feedback bad" },
    h("strong", {}, "Almost — here's the rule again."),
    h("p", { class: "lf-answer" }, "Right answer: ", h("strong", {}, formatAnswer(item, answerOf(item)))),
    h("p", {}, emph(item.why)),
    say ? h("p", { class: "lf-say" }, "💡 ", say) : null);
}

/**
 * opts: { practice: boolean, mistakes, heading, onDone({ answers, graded, correct }) }.
 * answers are [{ key, r, ms }] for the server; graded is the device's own grading (practice only).
 */
export function runItems(items, opts) {
  const root = h("div", { class: "lf-run" });
  const dots = dotsEl(items.length);
  const counter = h("span", { class: "muted small" });
  const slot = h("div");
  const answers = [], graded = [];
  let index = 0;
  root.append(h("div", { class: "row" }, opts.heading ? h("strong", {}, opts.heading) : null, counter, h("span", { class: "right" }, dots)), slot);

  function show() {
    const item = items[index];
    const shown = Date.now();
    let response = null, done = false;
    counter.textContent = `${index + 1} of ${items.length}`;
    dots.set(index, "now");
    const fb = h("div");
    const last = index + 1 >= items.length;
    const nextBtn = h("button", { class: "primary", hidden: true, onclick: advance }, last ? "See how you did" : "Next");
    const go = h("button", { class: "primary", disabled: true, onclick: () => submit() }, opts.practice ? "Check" : last ? "Finish" : "Next");
    const view = itemView(item, (r, how) => {
      response = r;
      go.disabled = r === null;
      if (r !== null && (how === "enter" || (how === "tap" && opts.practice))) submit();
    });
    function submit() {
      if (done || response === null) return;
      done = true;
      answers.push({ key: item.key, r: response, ms: Date.now() - shown });
      if (!opts.practice) { dots.set(index, "done"); advance(); return; }
      const g = gradeItem(item, response);
      graded.push({ key: item.key, correct: g.correct, code: g.code });
      view.lock();
      view.mark(response, g.correct);
      dots.set(index, g.correct ? "good" : "bad");
      view.el.classList.add(g.correct ? "pulse-good" : "shake");
      fb.replaceChildren(feedbackEl(item, response, g, opts.mistakes));
      go.hidden = true;
      nextBtn.hidden = false;
      nextBtn.focus();
    }
    slot.replaceChildren(h("div", { class: "card lf-q" }, view.el, fb, h("div", { class: "row", style: "margin-top:10px" }, go, nextBtn)));
  }

  function advance() {
    index += 1;
    if (index < items.length) show();
    else opts.onDone({ answers, graded, correct: graded.filter((g) => g.correct).length });
  }

  if (items.length) show();
  else setTimeout(() => opts.onDone({ answers, graded, correct: 0 }), 0);
  return root;
}
