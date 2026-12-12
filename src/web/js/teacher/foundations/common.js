// Shared bits for the teacher Grammar Foundations views: names, plain-English labels, chips and flag cards.
import { post } from "../../api.js";
import { busy, fmtDate, h, toast } from "../../ui.js";

export const STAGE_NAMES = ["Level 1", "Level 2", "Level 3", "Level 4", "Level 5", "Level 6", "Level 7", "Past Level 7"];
export const stageLabel = (s) => (s === null || s === undefined ? "–" : (STAGE_NAMES[s] ?? `Level ${s + 1}`));

/** One plain line per signal. A flag is only a signal; nothing happens to the student by itself. */
export const FLAG_TEXT = {
  stuck: ["Stuck on a topic", "Missed the same drill twice. The app showed the lesson again; a short talk may help."],
  rapid: ["Answers came very fast", "Many right answers in under 2 seconds each. Maybe guessing, or answers from someone else."],
  "ability-jump": ["Score much higher than their drill work", "Did far better on the test than in daily drills. Worth checking it was their own work."],
  "speed-change": ["Much faster than usual on a test", "Answered the test more than twice as fast as their normal drill speed."],
  "shared-wrong": ["Same wrong answers as a classmate", "Gave the same wrong answers as another student on today's test."],
  "pass-then-miss": ["Passed, then keeps missing it", "Passed this level's Challenge but has missed most review items on it since."],
  checkpoint: ["Forgetting earlier topics", "Missed review items on several earlier topics, so a check-up opened. No action needed unless you want to re-teach."],
};
/** Only these come from a Challenge or check-up result, so only these can be re-sat. */
const TEST_FLAGS = new Set(["ability-jump", "speed-change", "shared-wrong", "pass-then-miss"]);
export const canResit = (f) => TEST_FLAGS.has(f.kind) && f.stage !== null && f.stage !== undefined && f.status === "open";

export const pct = (rate) => `${Math.round(rate * 100)}%`;
export const day = (iso) => (iso ? fmtDate(iso).split(",")[0] : "");

/** Simple table, or a muted note when there are no rows. */
export function table(headers, rows, empty = "Nothing yet.", cls = "") {
  if (!rows.length) return h("p", { class: "muted", style: "padding:12px" }, empty);
  return h("table", cls ? { class: cls } : {}, h("thead", {}, h("tr", {}, ...headers.map((t) => h("th", {}, t)))), h("tbody", {}, ...rows));
}

export const card = (title, ...children) => h("div", { class: "card table-wrap" }, h("h3", { style: "padding:12px 12px 0" }, title), ...children);

/** State chips for one topic row from GET /students/:id. */
export function stateChips(t) {
  const chips = [];
  const c = (cls, text, title) => chips.push(h("span", { class: `fchip ${cls}`, title }, text));
  if (t.state === "new") c("new", "new");
  else if (t.state === "learning") c("learning", `learning, drill ${t.gateLevel}`, "Drill 1 spot it, 2 choose it, 3 fix or make it");
  else if (t.state === "story") c("learning", "story", "Back to the story: its grammar questions");
  else if (t.state === "practice") c("learning", `practice ${t.passes} of 3`, "Mixed practice with no tip");
  else if (t.state === "mastered") c("mastered", t.due ? `mastered · review ${t.due}` : "mastered", "Kept with spaced review");
  else if (t.state === "shaky") c("shaky", "needs review", "Missed two reviews in a row: one short drill set to put it back on track");
  else c("new", t.state);
  if (t.gateMisses >= 2) c("shaky", "stuck");
  if (t.mission) c("mission", "catch-up", "Catch-up topic: a gap from an earlier level");
  if (t.assigned) c("mission", "assigned by you");
  return chips;
}

/** One integrity flag with its explanation and the teacher's buttons. */
export function flagCard(f, done, opts = {}) {
  const [label, line] = FLAG_TEXT[f.kind] ?? [f.kind, ""];
  const dismiss = h("button", { onclick: () => busy(dismiss, async () => {
    await post(`/api/levels/foundations/flags/${f.id}/dismiss`); toast("Dismissed. Nothing changed for the student."); done();
  }) }, "Dismiss");
  const stageName = STAGE_NAMES[f.stage] ?? `stage ${f.stage}`;
  const resit = canResit(f) && h("button", { onclick: () => busy(resit, async () => {
    const ok = confirm(`Ask ${f.name ?? "this student"} to re-sit the ${stageName} grammar Challenge?\n\n`
      + `They keep their reading level. Only the grammar part of that Challenge is cleared, and their grammar goes back to ${stageName} until they pass it again.\n\n`
      + "Best done in class: set a class PIN in Settings and announce it when they are ready.");
    if (!ok) return;
    await post(`/api/levels/foundations/flags/${f.id}/resit`); toast("Re-sit set. The student retakes that grammar Challenge."); done();
  }) }, "Ask to re-sit");
  const status = f.status !== "open" && h("span", { class: `badge ${f.status === "resit" ? "pending" : "rejected"}` }, f.status === "resit" ? "re-sit asked" : "dismissed");
  return h("div", { class: `fflag ${f.status}` },
    h("div", { class: "row" }, h("strong", {}, label), opts.showName && f.name && h("a", { href: "#", onclick: (e) => { e.preventDefault(); opts.open?.(f.student_id); } }, f.name),
      f.stage !== null && f.stage !== undefined && h("span", { class: "muted small" }, stageName), h("span", { class: "muted small right" }, day(f.created_at)), status),
    h("div", { class: "small" }, line),
    f.detail && h("div", { class: "small muted" }, `What the app saw: ${f.detail}`),
    f.status === "open" && h("div", { class: "row", style: "margin-top:6px" }, dismiss, resit));
}
