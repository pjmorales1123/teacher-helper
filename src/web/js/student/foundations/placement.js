// Grammar placement: rounds of four server-graded questions, then one result screen with rank, grammar stage and missions.
import { get, post } from "../../api.js";
import { h } from "../../ui.js";
import { rankEl } from "../../levels-art/index.js";
import { celebrate } from "../levels/result.js";
import { runItems } from "./runner.js";
import { isOffline } from "./store.js";

const BASE = "/api/student/levels/foundations/placement";
const OFFLINE = "This part needs a connection. Connect to the class Wi-Fi and tap Try again.";

/** opts.afterReading: true when it follows the reading placement (one combined result at the end). */
export function grammarPlacement(goHome, opts = {}) {
  const body = h("div");
  const root = h("div", { class: "lf-placement" },
    opts.afterReading ? null : h("div", { class: "toolbar" }, h("button", { onclick: goHome }, "← Back"), h("h2", {}, "Grammar starting point")), body);
  const retry = (fn) => h("button", { class: "primary", onclick: fn }, "Try again");
  const problem = (e, fn) => body.replaceChildren(h("div", { class: "card" }, h("p", {}, isOffline(e) ? OFFLINE : e.message),
    h("div", { class: "row" }, retry(fn), h("button", { onclick: goHome }, "Back"))));

  body.append(h("div", { class: "card" },
    h("h2", {}, opts.afterReading ? "Reading part done! Now grammar." : "Find your grammar starting point"),
    h("p", {}, "About 5 minutes. Rounds of 4 quick questions. No hints — just do your best. When you do well, the next round gets harder."),
    h("button", { class: "primary", onclick: () => round() }, "Start")));

  async function round() {
    let r;
    try { r = await get(BASE); } catch (e) { return problem(e, round); }
    body.replaceChildren(h("div", { class: "card" }, h("h3", {}, `Round ${r.round}`), h("p", { class: "muted small" }, "Answer all four. Your answers are checked at the end of the round.")),
      runItems(r.items, { practice: false, heading: `Round ${r.round}`, onDone: (out) => send(out.answers) }));
  }

  async function send(answers) {
    let res;
    try { res = await post(BASE, { answers }); } catch (e) { return problem(e, () => send(answers)); }
    if (!res.done) {
      body.replaceChildren(h("div", { class: "card" }, h("h3", {}, "Round done ✓"), h("p", {}, "Nice. Here comes the next round."),
        h("button", { class: "primary", onclick: () => round() }, "Next round")));
      return;
    }
    body.replaceChildren(placementResult(res, goHome));
  }
  return root;
}

export function placementResult(res, goHome) {
  celebrate(40);
  return h("div", { class: "card result passed lf-place-result" },
    h("div", { class: "hero-rank" }, rankEl(res.rank, 72),
      h("div", {}, h("div", { class: "muted small" }, "YOUR RANK"), h("div", { class: "hero-name lf-dark" }, res.rankName))),
    h("p", { style: "margin-top:12px" }, "Your grammar stage: ", h("strong", {}, res.stageName)),
    h("p", { class: "small" }, "One rank for reading and grammar. To rank up, pass both parts of the next Challenge."),
    res.missions?.length ? h("div", { class: "lf-missions" }, h("strong", {}, "Foundation missions unlocked"),
      h("p", { class: "small" }, "Short tune-ups on earlier skills. They make everything after them easier."),
      h("ul", {}, ...res.missions.map((m) => h("li", {}, m)))) : null,
    h("button", { class: "primary", style: "margin-top:10px", onclick: goHome }, "Open my map"));
}
