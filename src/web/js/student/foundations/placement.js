// Grammar placement: rounds of four server-graded questions, then one result screen with the reading and grammar levels and any catch-up topics.
import { get, post } from "../../api.js";
import { h, loadingEl, withWaiting } from "../../ui.js";
import { runItems } from "./runner.js";
import { isOffline } from "./store.js";

const BASE = "/api/student/levels/foundations/placement";
const OFFLINE = "This part needs a connection. Connect to the class Wi-Fi and tap Try again.";

/** What to say between rounds. It matches how the round went, without giving the score. */
function roundLine(correct) {
  if (typeof correct !== "number") return "Here comes the next round.";
  if (correct >= 3) return "The next round is a little harder.";
  if (correct >= 1) return "The next round is a little easier.";
  return "The next round is easier. Take your time.";
}

/** opts.afterReading: true when it follows the reading placement (one combined result at the end). */
export function grammarPlacement(goHome, opts = {}) {
  const body = h("div");
  const root = h("div", { class: "lf-placement" },
    opts.afterReading ? null : h("div", { class: "toolbar" }, h("button", { onclick: goHome }, "← Back"), h("h2", {}, "Grammar starting point")), body);
  const retry = (fn) => h("button", { class: "primary", onclick: fn }, "Try again");
  const problem = (e, fn) => body.replaceChildren(h("div", { class: "card" }, h("p", {}, isOffline(e) ? OFFLINE : e.message),
    h("div", { class: "row" }, retry(fn), h("button", { onclick: goHome }, "Back"))));

  body.append(h("div", { class: "card" },
    h("h2", {}, opts.afterReading ? "Reading check done" : "Find your grammar starting point"),
    h("p", {}, opts.afterReading ? "Next, a few grammar questions, one at a time. There are no hints." : "About 5 minutes. Rounds of 4 questions, with no hints. Each round adjusts to your answers."),
    h("div", { class: "q-actions" }, h("button", { class: "primary", onclick: () => round() }, opts.afterReading ? "Start grammar" : "Start"))));

  async function round() {
    let r;
    try { r = await withWaiting(get(BASE), () => body.replaceChildren(loadingEl("Getting your questions…"))); } catch (e) { return problem(e, round); }
    body.replaceChildren(h("p", { class: "muted small" }, "Answer all four. Your answers are checked at the end of the round."),
      runItems(r.items, { practice: false, heading: `Round ${r.round}`, onDone: (out) => send(out.answers) }));
  }

  async function send(answers) {
    let res;
    try { res = await withWaiting(post(BASE, { answers }), () => body.replaceChildren(loadingEl("Checking your answers…"))); } catch (e) { return problem(e, () => send(answers)); }
    if (!res.done) {
      body.replaceChildren(h("div", { class: "card view-in" }, h("h3", {}, "Round done"), h("p", {}, roundLine(res.correct)),
        h("div", { class: "q-actions" }, h("button", { class: "primary", onclick: () => round() }, "Next round"))));
      return;
    }
    opts.onStep?.(3);
    body.replaceChildren(placementResult(res, goHome));
  }
  return root;
}

export function placementResult(res, goHome) {
  return h("div", { class: "card lf-place-result" },
    h("h2", {}, "Your starting levels"),
    h("div", { class: "lv-levels" },
      h("div", {}, h("div", { class: "lv-label" }, "Reading"), h("div", { class: "lv-level" }, res.rankName)),
      h("div", {}, h("div", { class: "lv-label" }, "Grammar"), h("div", { class: "lv-level" }, res.stageName))),
    h("p", { class: "small" }, "To move up a level, pass both the reading and the grammar part of the next Challenge."),
    res.missions?.length ? h("div", { class: "lf-missions" }, h("strong", {}, "Catch-up topics"),
      h("p", { class: "small" }, "Earlier topics to practise first. They are on your grammar list."),
      h("ul", {}, ...res.missions.map((m) => h("li", {}, m)))) : null,
    h("div", { class: "q-actions" }, h("button", { class: "primary", onclick: goHome }, "Open my LEVELS")));
}
