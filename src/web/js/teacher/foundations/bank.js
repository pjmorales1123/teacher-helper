// Drill bank list: every grammar topic by stage, its item counts and whether a teacher has checked it.
import { get } from "../../api.js";
import { h } from "../../ui.js";
import { stageLabel, table } from "./common.js";

export const statusBadge = (status) => h("span", { class: `badge ${status === "approved" ? "approved" : "pending"}` }, status === "approved" ? "Approved" : "AI draft");

export async function renderBank(nav) {
  const list = await get("/api/levels/foundations/bank");
  const approved = list.filter((t) => t.status === "approved").length;
  const stages = new Map();
  for (const t of list) stages.set(t.stage, [...(stages.get(t.stage) ?? []), t]);
  const row = (t) => h("tr", {},
    h("td", {}, h("a", { href: "#", onclick: (e) => { e.preventDefault(); nav.topic(t.id); } }, t.title), h("div", { class: "muted small" }, t.deped)),
    h("td", {}, t.levels[0]), h("td", {}, t.levels[1]), h("td", {}, t.levels[2]), h("td", {}, t.challenge), h("td", {}, t.total),
    h("td", { class: "small" }, t.kinds.join(", ")),
    h("td", {}, statusBadge(t.status)));
  return h("div", {},
    h("div", { class: "notice" }, h("strong", {}, "Every topic here was drafted by AI. "),
      "Students can already use them, but please read each topic (story, lesson and items) and approve it only when it is right. If something is wrong, leave it as AI draft and note the item so it can be fixed. ",
      `Checked so far: ${approved} of ${list.length}.`),
    ...[...stages].map(([s, topics]) => h("div", { class: "card table-wrap" },
      h("h3", { style: "padding:12px 12px 0" }, `Stage ${stageLabel(s)}`),
      table(["Topic", "Drill 1", "Drill 2", "Drill 3", "Challenge", "All items", "Drill kinds", "Status"], topics.map(row)))),
    h("p", { class: "muted small" }, "Drill 1 spot it, drill 2 choose it, drill 3 fix or make it. Challenge items are only used in the level Challenge and Checkpoints. ",
      "All items also counts the lesson checks and story questions. Levels 4–7 have no written topics yet; their placement uses Grammar Rush questions."));
}
