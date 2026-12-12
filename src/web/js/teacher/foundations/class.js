// Class view: flags that need the teacher, stuck students, weak topics, common mistakes, then every student.
import { get } from "../../api.js";
import { h } from "../../ui.js";
import { withSection } from "../../section.js";
import { rankEl } from "../../levels-art/index.js";
import { card, day, flagCard, pct, stageLabel, table } from "./common.js";

const link = (text, onclick) => h("a", { href: "#", onclick: (e) => { e.preventDefault(); onclick(); } }, text);

function needsYou(o, nav) {
  return h("div", { class: "card" }, h("h3", {}, `Needs you (${o.flags.length})`),
    h("p", { class: "muted small" }, "These are signals, not verdicts. The app never takes a rank, score or XP away on its own. ",
      "You look, you decide: Dismiss if it is fine, or ask the student to re-sit a grammar Challenge."),
    o.flags.length ? flagList(o.flags, nav) : h("p", { class: "muted" }, "Nothing to check right now."));
}

/** The first three flags, with the rest one click away so the class table stays near the top. */
function flagList(flags, nav) {
  const el = h("div", { class: "fflags" }, ...flags.slice(0, 3).map((f) => flagCard(f, nav.class, { showName: true, open: nav.student })));
  if (flags.length > 3) {
    const more = h("button", { onclick: () => { more.replaceWith(...flags.slice(3).map((f) => flagCard(f, nav.class, { showName: true, open: nav.student }))); } }, `Show ${flags.length - 3} more`);
    el.append(more);
  }
  return el;
}

function studentRow(s, nav) {
  const muted = (t) => h("span", { class: "muted" }, t);
  return h("tr", {},
    h("td", {}, link(s.name, () => nav.student(s.id)), h("div", { class: "muted small" }, s.section)),
    h("td", {}, h("span", { class: "row nowrap" }, rankEl(s.rank, 24), s.rankName)),
    h("td", {}, s.placed ? stageLabel(s.stage) : muted("not placed yet")),
    h("td", {}, s.stageTopics ? h("span", { class: `heat ${s.mastered === s.stageTopics ? "h2" : s.mastered ? "h1" : "h0"}` }, `${s.mastered}/${s.stageTopics}`) : muted("no topics written")),
    h("td", { class: "small" }, s.doing ?? muted("–")),
    h("td", { class: "small" }, s.missions.length ? s.missions.join(", ") : muted("–")),
    h("td", {}, s.shaky || muted("0")),
    h("td", { class: "small" }, s.stuck.length ? h("span", { class: "fchip shaky" }, s.stuck.join(", ")) : muted("–")),
    h("td", {}, s.flags ? h("span", { class: "badge missing" }, s.flags) : muted("0")),
    h("td", { class: "small" }, s.lastActive ? day(s.lastActive) : muted("never")));
}

export async function renderClass(nav) {
  const o = await get(withSection("/api/levels/foundations/overview"));
  const placed = o.students.filter((s) => s.placed).length;
  return h("div", {},
    h("p", { class: "muted small" }, `${placed} of ${o.students.length} students have taken the grammar placement. Use the Section picker on the left to see one class.`),
    needsYou(o, nav),
    h("div", { class: "cols-3" },
      card("Stuck students",
        h("p", { class: "muted small", style: "padding:0 12px" }, "Missed the same drill level twice. A few minutes of one-on-one help usually fixes it."),
        table(["Student", "Topics"], o.stuck.map((s) => h("tr", {}, h("td", {}, link(s.name, () => nav.student(s.id))), h("td", { class: "small" }, s.topics.join(", ")))), "No one is stuck.")),
      card("Weakest topics (last 2 weeks)",
        h("p", { class: "muted small", style: "padding:0 12px" }, "Share of wrong answers, topics with at least 5 answers. Good for whole-class re-teaching."),
        table(["Topic", "Wrong", "Answers"], o.weakTopics.map((t) => h("tr", {}, h("td", {}, t.title),
          h("td", {}, h("span", { class: `heat ${t.rate >= 0.4 ? "h0" : t.rate >= 0.2 ? "h1" : "h2"}` }, pct(t.rate))), h("td", {}, `${t.wrong}/${t.total}`))), "Not enough answers yet.")),
      card("Common mistakes",
        h("p", { class: "muted small", style: "padding:0 12px" }, "The same mistake made by many students. The text is what the app tells them."),
        table(["Mistake", "Students"], o.commonMistakes.map((m) => h("tr", {},
          h("td", { class: "small" }, m.say, h("div", { class: "muted" }, `${m.title} · ${m.times} ${m.times === 1 ? "time" : "times"}`)), h("td", {}, m.students))), "No mistakes recorded yet."))),
    card("Students",
      table(["Student", "Rank", "Grammar stage", "Mastered in stage", "Learning now", "Foundation missions", "Shaky", "Stuck", "Open flags", "Last active"],
        o.students.map((s) => studentRow(s, nav)), "Add students first.")),
    h("p", { class: "muted small" }, "Mastered in stage: topics kept in spaced review out of the topics in the student's grammar stage. ",
      "Foundation missions: gaps from earlier stages the student is fixing. Shaky: topics missed twice in review."));
}
