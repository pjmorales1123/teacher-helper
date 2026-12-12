// One student's grammar: stage, placement, every topic with its state, and the teacher's controls.
import { get, post, put } from "../../api.js";
import { busy, h, toast } from "../../ui.js";
import { STAGE_NAMES, stageLabel, stateChips } from "./common.js";
import { LEVEL_TITLES } from "../../student/levels/level-titles.js";
import { flagsCard, mistakesCard, partsCard, placementText, testsCard } from "./student-more.js";

const base = (id) => `/api/levels/foundations/students/${id}`;

function controls(d, id, reload) {
  const stageSel = h("select", {}, ...STAGE_NAMES.map((n, s) => h("option", { value: s, selected: s === d.stage }, n)));
  const setStage = h("button", { onclick: () => busy(setStage, async () => {
    const s = Number(stageSel.value);
    if (!confirm(`Put ${d.student.name} on grammar ${STAGE_NAMES[s]}? Earlier levels count as passed.`)) return;
    await put(`${base(id)}/stage`, { stage: s }); toast("Grammar level set."); reload();
  }) }, "Set grammar level");
  const byStage = new Map();
  for (const t of d.topics) byStage.set(t.stage, [...(byStage.get(t.stage) ?? []), t]);
  const topicSel = h("select", {}, ...[...byStage].map(([s, list]) => h("optgroup", { label: stageLabel(s) },
    ...list.map((t) => h("option", { value: t.id }, `${t.title} (${t.state})`)))));
  const assign = h("button", { onclick: () => busy(assign, async () => {
    const t = d.topics.find((x) => x.id === topicSel.value);
    if (!t || !confirm(`Assign "${t.title}" to ${d.student.name}? They go back to its lesson and drills, then review.`)) return;
    await post(`${base(id)}/assign`, { topic: t.id }); toast("Topic assigned."); reload();
  }) }, "Assign topic");
  const reset = h("button", { onclick: () => busy(reset, async () => {
    if (!confirm(`Let ${d.student.name} retake the grammar placement? Topics they already have are kept; the placement only sets their grammar level again.`)) return;
    await post(`${base(id)}/reset-placement`); toast("They will take the grammar placement next time."); reload();
  }) }, "Retake grammar placement");
  return h("div", { class: "card no-print" }, h("h3", {}, "Your controls"),
    h("div", { class: "row" }, stageSel, setStage),
    h("div", { class: "row", style: "margin-top:8px" }, topicSel, assign),
    h("div", { class: "row", style: "margin-top:8px" }, reset),
    h("p", { class: "muted small", style: "margin-top:8px" }, "Assigning a topic sends the student back to its lesson and drills (a topic they already know starts at drill level 2)."));
}

function topicsCard(d) {
  const groups = new Map();
  for (const t of d.topics) groups.set(t.stage, [...(groups.get(t.stage) ?? []), t]);
  const rows = (list) => list.map((t) => h("div", { class: "ftopic-row" }, h("span", {}, t.title), h("span", { class: "row" }, ...stateChips(t))));
  return h("div", { class: "card" }, h("h3", {}, "Topics"),
    ...[...groups].map(([s, list]) => {
      const done = list.filter((t) => t.state === "mastered").length;
      const label = `${stageLabel(s)}: ${LEVEL_TITLES[s] ?? ""} · ${done} of ${list.length} done`;
      // A level with every topic done folds away; the open one stays in view.
      return done === list.length
        ? h("details", { class: "ftopic-group" }, h("summary", { class: "small muted" }, label), ...rows(list))
        : h("div", { class: "ftopic-group" }, h("div", { class: "small muted" }, label), ...rows(list));
    }));
}

export async function renderStudent(id, nav) {
  const d = await get(base(id));
  const reload = () => nav.student(id);
  const mastered = d.topics.filter((t) => t.state === "mastered").length;
  return h("div", {},
    h("div", { class: "toolbar no-print" }, h("button", { onclick: nav.class }, "← Class"), h("h2", {}, d.student.name),
      h("span", { class: "muted" }, d.student.section),
      h("button", { class: "right", onclick: () => nav.readingStudent(id) }, "Reading level (change it)"),
      h("button", { onclick: () => print() }, "Print")),
    h("div", { class: "grid", style: "margin-bottom:14px" },
      h("div", { class: "card" }, h("div", { class: "stat" }, d.placed ? stageLabel(d.stage) : "Not placed"), h("div", {}, d.placed || !d.stage ? `grammar: ${LEVEL_TITLES[d.stage] ?? ""}` : `grammar (was ${stageLabel(d.stage)})`),
        h("div", { class: "muted small" }, placementText(d)),
        d.checkpoint !== null && d.checkpoint !== undefined && h("div", { class: "small" }, `Check-up open: ${LEVEL_TITLES[d.checkpoint] ?? stageLabel(d.checkpoint)}`)),
      h("div", { class: "card" }, h("div", { class: "stat" }, `${mastered}/${d.topics.length}`), h("div", {}, "topics done"),
        h("div", { class: "muted small" }, `${d.topics.filter((t) => t.mission).length} catch-up topics · ${d.topics.filter((t) => t.state === "shaky").length} shaky`)),
      h("div", { class: "card" }, h("div", { class: "stat" }, d.accuracy === null ? "–" : `${d.accuracy}%`), h("div", {}, "accuracy, last 30 days"),
        h("div", { class: "muted small" }, `${d.answers} answers`))),
    h("div", { class: "split" }, topicsCard(d),
      h("div", {}, controls(d, id, reload), mistakesCard(d))),
    h("div", { class: "cols-3" }, testsCard(d), partsCard(d), flagsCard(d, reload)));
}
