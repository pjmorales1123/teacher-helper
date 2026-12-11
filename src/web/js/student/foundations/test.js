// Checkpoint and stage Challenge: online only, picked and graded on the server, no feedback until the end.
import { post } from "../../api.js";
import { h } from "../../ui.js";
import { celebrate } from "../levels/result.js";
import { formatAnswer } from "./items.js";
import { stageLabel } from "./lesson.js";
import { runItems } from "./runner.js";
import { isOffline } from "./store.js";

const BASE = "/api/student/levels/foundations";
const OFFLINE = "Tests need a connection. Connect to the class Wi-Fi and try again — your practice still works offline.";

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
    ? "Questions from this stage and a few from earlier ones. Score 80% to pass. No hints and no answers until the end — take your time."
    : "Ten questions on topics you learned before. Get 7 to keep them strong. No hints until the end.";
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
  if (r.rankUp) return [`RANK UP → ${r.rankName}!`, `You passed the ${t.stageName} Challenge. Your new grammar stage is ${stageLabel(r.nextStage)}.`];
  if (r.kind === "challenge" && r.passed) return [`${t.stageName} Challenge passed!`, `New grammar stage: ${stageLabel(r.nextStage)}.${t.stage >= 1 ? " When the reading Challenge of this rank is passed too, your rank goes up." : ""}`];
  if (r.passed) return ["Checkpoint cleared! ✓", "Those topics are strong. They go back to spaced review."];
  if (r.kind === "checkpoint") return ["Foundation missions unlocked", "Some earlier topics need a quick tune-up. Short missions rebuild them. Your rank stays the same."];
  return ["Not yet — keep it sharp", `You need ${t.passMark} of ${r.total}. Read the answers below, practise, and try again tomorrow (or in class with the PIN).`];
}

function testResult(t, r, goHome) {
  const [title, text] = headline(t, r);
  if (r.passed) celebrate(r.rankUp ? 90 : 40);
  const itemOf = (key) => t.items.find((i) => i.key === key) ?? { type: "mc" };
  return [
    h("div", { class: `card result ${r.passed ? "passed" : ""}` }, h("h2", {}, title), h("p", {}, text),
      h("div", { class: "row" }, h("span", { class: "stat" }, `${r.score} / ${r.total}`), h("span", { class: "muted" }, `pass mark ${t.passMark}`),
        r.xp ? h("span", { class: "xp-chip" }, `+${r.xp} XP`) : null),
      r.missions?.length ? h("div", { class: "lf-missions" }, h("strong", {}, "Your Foundation missions:"), h("ul", {}, ...r.missions.map((m) => h("li", {}, m)))) : null,
      h("button", { class: "primary", style: "margin-top:10px", onclick: goHome }, "Back to LEVELS")),
    h("div", { class: "card" }, h("h3", {}, "Answers"), ...r.results.map((x, i) => h("div", { class: `review-row ${x.correct ? "good" : "bad"}` },
      h("div", {}, h("strong", {}, `${i + 1}. `), x.prompt),
      h("div", { class: "small" }, x.correct ? "✓ Correct" : "✗ Right answer: ", x.correct ? null : h("strong", {}, formatAnswer(itemOf(x.key), x.answer))),
      h("div", { class: "small muted" }, x.why),
      !x.correct && x.say ? h("div", { class: "small lf-say" }, "💡 ", x.say) : null))),
  ];
}
