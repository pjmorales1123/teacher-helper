// One drill-bank topic for checking: story, lesson, mistakes and every item, with Approve / Mark as draft.
import { get, post } from "../../api.js";
import { busy, h, toast } from "../../ui.js";
import { statusBadge } from "./bank.js";
import { stageLabel } from "./common.js";
import { emph, itemEl } from "./items.js";

const GROUPS = [
  ["lesson", 0, "Lesson checks", "Quick checks right after the lesson."],
  ["story", 0, "Story questions", "Reading questions and grammar questions about the story."],
  ["drill", 1, "Drill level 1: spot it", "5 items a set, 4 right to pass."],
  ["drill", 2, "Drill level 2: choose it", "5 items a set, 4 right to pass."],
  ["drill", 3, "Drill level 3: fix or make it", "5 items a set, 4 right to pass."],
  ["challenge", null, "Challenge items", "Only used in the level Challenge and Checkpoints, never in practice."],
];

function itemGroups(t) {
  return GROUPS.map(([pool, level, title, note]) => {
    const list = t.items.filter((i) => i.pool === pool && (level === null || pool !== "drill" || i.level === level));
    if (!list.length) return null;
    return h("details", { class: "card fgroup" }, h("summary", {}, h("strong", {}, `${title} (${list.length})`), h("span", { class: "muted small" }, ` ${note}`)),
      h("ol", { class: "fitems" }, ...list.map((i) => itemEl(i, t.mistakes))));
  });
}

export async function renderTopic(id, nav) {
  const t = await get(`/api/levels/foundations/bank/${encodeURIComponent(id)}`);
  const approved = t.status === "approved";
  const toggle = h("button", { class: approved ? "" : "primary", onclick: () => busy(toggle, async () => {
    await post(`/api/levels/foundations/bank/${encodeURIComponent(id)}/status`, { status: approved ? "ai-draft" : "approved" });
    toast(approved ? "Marked as AI draft." : "Approved. Thank you for checking it."); nav.topic(id);
  }) }, approved ? "Mark as draft" : "Approve");
  const { lesson, story } = t;
  return h("div", {},
    h("div", { class: "toolbar" }, h("button", { onclick: nav.bank }, "← Drill bank"), h("h2", {}, t.title), statusBadge(t.status), h("span", { class: "right" }, toggle)),
    h("p", { class: "muted small" }, `Stage ${stageLabel(t.stage)} · ${t.deped} · ${t.items.length} items. `,
      approved ? "You approved this topic." : "Drafted by AI: read it through, then Approve when it is right."),
    h("div", { class: "cols-2" },
      h("div", { class: "card" }, h("h3", {}, `Story: ${story.title}`),
        h("div", { class: "passage small" }, ...String(story.text ?? "").split("\n").filter(Boolean).map((p) => h("p", {}, emph(p))))),
      h("div", { class: "card" }, h("h3", {}, "Lesson"),
        h("p", {}, h("strong", {}, "Rule: "), emph(lesson.rule)),
        h("p", { class: "small" }, h("strong", {}, "Filipino tip: "), emph(lesson.filipino)),
        h("div", { class: "small" }, h("strong", {}, "Examples")),
        h("ul", { class: "small" }, ...(lesson.examples ?? []).map((e) => h("li", {}, emph(e)))),
        lesson.pair && h("div", { class: "fpair small" },
          h("div", { class: "ok" }, "✓ ", lesson.pair.right), h("div", { class: "bad" }, "✗ ", lesson.pair.wrong),
          h("div", { class: "muted" }, lesson.pair.note)))),
    h("div", { class: "card table-wrap" }, h("h3", { style: "padding:12px 12px 0" }, "Mistakes this topic watches for"),
      h("p", { class: "muted small", style: "padding:0 12px" }, "Each wrong answer is tied to one of these. The text is what the student sees after that mistake."),
      h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Code"), h("th", {}, "What the student is told"))),
        h("tbody", {}, ...Object.entries(t.mistakes).map(([code, m]) => h("tr", {}, h("td", { class: "small" }, code), h("td", { class: "small" }, m.say)))))),
    ...itemGroups(t),
    h("div", { class: "row" }, h("button", { onclick: nav.bank }, "← Drill bank")));
}
