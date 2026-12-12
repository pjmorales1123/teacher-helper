// Checkpoint and stage Challenge: online only, picked and graded on the server, no feedback until the end.
import { post } from "../../api.js";
import { h } from "../../ui.js";
import { awardEl, celebrate } from "../../levels-art/medals.js";
import { formatAnswer } from "./items.js";
import { stageLabel } from "./lesson.js";
import { runItems } from "./runner.js";
import { isOffline } from "./store.js";

const BASE = "/api/student/levels/foundations";
const OFFLINE = "Tests need a connection. Connect to the class Wi-Fi and try again. Your practice still works offline.";

/** kind: "challenge" | "checkpoint". fh is the grammar home (for the PIN rule and names). */
export function playTest(kind, fh, goHome) {
  const name = kind === "challenge" ? `${fh.stageName} Challenge` : `${fh.checkpoint?.stageName ?? ""} Checkpoint`;
  const body = h("div");
  const root = h("div", {}, h("div", { class: "toolbar" }, h("button", { onclick: goHome }, "← Back"), h("h2", {}, name)), body);
  const msg = h("p", { class: "lf-error" });
  const fail = (e) => { msg.textContent = isOffline(e) ? OFFLINE : e.message; };
  const pin = h("input", { type: "text", inputmode: "numeric", autocomplete: "off", placeholder: "Class PIN", maxlength: "6", class: "lf-pin" });
  const startBtn = h("button", { class: "primary", onclick: () => start() }, "Start");
  const about = kind === "challenge"
    ? "Questions from this level and a few from earlier ones. Score 80% to pass. There are no hints, and the answers come at the end."
    : "Ten questions on topics you learned before. Get 7 to pass. There are no hints, and the answers come at the end.";
  body.append(h("div", { class: "card" }, h("p", {}, about),
    fh.pinRequired ? h("div", { class: "field" }, h("label", {}, "Ask your teacher for today's class PIN"), pin) : null,
    navigator.onLine === false ? h("p", { class: "lf-error" }, OFFLINE) : null,
    h("div", { class: "row" }, startBtn), msg));

  async function start() {
    msg.textContent = "";
    if (fh.pinRequired && !pin.value.trim()) { msg.textContent = "Type the class PIN first."; return; }
    startBtn.disabled = true;
    let t;
    try { t = await post(`${BASE}/test/${kind}/start`, { pin: pin.value.trim() }); } catch (e) { fail(e); startBtn.disabled = false; return; }
    body.replaceChildren(h("p", { class: "muted small" }, `${t.items.length} questions · pass mark ${t.passMark} of ${t.items.length}`),
      runItems(t.items, { practice: false, heading: name, onDone: (out) => finish(t, out.answers) }));
  }

  async function finish(t, answers) {
    const send = h("button", { class: "primary", onclick: () => finish(t, answers) }, "Send my answers");
    let res;
    try { res = await post(`${BASE}/test/${t.id}/finish`, { answers }); } catch (e) {
      fail(e);
      body.replaceChildren(h("div", { class: "card" }, h("h3", {}, "Your answers are ready to send"), msg, send));
      return;
    }
    body.replaceChildren(...testResult(t, res, goHome));
  }
  return root;
}

function headline(t, r) {
  if (r.rankUp) return [`You moved up to ${r.rankName}`, `You passed the ${t.stageName} grammar Challenge. Your grammar is now at ${stageLabel(r.nextStage)}.`];
  if (r.kind === "challenge" && r.passed) return [`${t.stageName} grammar Challenge passed`, `Your grammar is now at ${stageLabel(r.nextStage)}.${t.stage >= 1 ? " When you also pass the reading Challenge for this level, you move up a level." : ""}`];
  if (r.passed) return ["Checkpoint passed", "Those topics are on track. They will come back in later reviews."];
  if (r.kind === "checkpoint") return ["Some topics need catch-up", "A few earlier topics need more practice. They are now on your grammar list. Your level stays the same."];
  return ["Not passed yet", `You need ${t.passMark} of ${r.total}. Read the answers below, practise, and try again tomorrow (or in class with the PIN).`];
}

function testResult(t, r, goHome) {
  const [title, text] = headline(t, r);
  const big = r.kind === "challenge" && r.passed ? awardEl({ kind: "trophy" }, 52) : null;
  if (big) celebrate(big);
  const itemOf = (key) => t.items.find((i) => i.key === key) ?? { type: "mc" };
  return [
    h("div", { class: `card result ${r.passed ? "passed" : ""}${big ? " with-award" : ""}` }, big, h("h2", {}, title), h("p", {}, text),
      h("div", { class: "row" }, h("span", { class: "stat" }, `${r.score} / ${r.total}`), h("span", { class: "muted" }, `pass mark ${t.passMark}`),
        r.xp ? h("span", { class: "xp-chip" }, `+${r.xp} XP`) : null),
      r.missions?.length ? h("div", { class: "lf-missions" }, h("strong", {}, "Catch-up topics:"), h("ul", {}, ...r.missions.map((m) => h("li", {}, m)))) : null,
      h("button", { class: "primary", style: "margin-top:10px", onclick: goHome }, "Back to LEVELS")),
    h("div", { class: "card" }, h("h3", {}, "Answers"), ...r.results.map((x, i) => h("div", { class: `review-row ${x.correct ? "good" : "bad"}` },
      h("div", {}, h("strong", {}, `${i + 1}. `), x.prompt),
      h("div", { class: "small" }, x.correct ? "✓ Correct" : "✗ Right answer: ", x.correct ? null : h("strong", {}, formatAnswer(itemOf(x.key), x.answer))),
      h("div", { class: "small muted" }, x.why),
      !x.correct && x.say ? h("div", { class: "small lf-say" }, x.say) : null))),
  ];
}
