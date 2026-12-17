import { pilot } from "../../student/foundations/pilot.js";
// Class view: flags that need the teacher, stuck students, weak topics, common mistakes, then every student.
import { preview } from "../../student/foundations/preview.js";
import { get, post } from "../../api.js";
import { ago, h, wrap } from "../../ui.js";
import { withSection } from "../../section.js";
import { card, flagCard, pct, stageLabel, table } from "./common.js";

const link = (text, onclick) => h("a", { href: "#", onclick: (e) => { e.preventDefault(); onclick(); } }, text);

function needsYou(o, nav) {
  return h("div", { class: "card" }, h("h3", {}, `To check (${o.flags.length})`),
    h("p", { class: "muted small" }, "Signals, not verdicts. The app never takes anything away on its own. Dismiss it, or ask the student to re-sit."),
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
  const help = [
    s.flags ? h("span", { class: "badge missing" }, `${s.flags} to check`) : null,
    s.stuck.length ? h("span", { class: "fchip shaky", title: s.stuck.join(", ") }, s.stuck.length === 1 ? `stuck: ${s.stuck[0]}` : `stuck on ${s.stuck.length} topics`) : null,
    s.missions.length ? h("span", { class: "small muted" }, `catch-up: ${s.missions.join(", ")}`) : null,
    s.shaky ? h("span", { class: "small muted" }, `${s.shaky} to review`) : null].filter(Boolean);
  return h("tr", {},
    h("td", { class: "cell-head" }, link(s.name, () => nav.student(s.id)), h("div", { class: "muted small" }, s.section)),
    h("td", { "data-label": "Level" }, wrap(s.placed ? [h("span", { class: "nowrap" }, s.main?.name ?? stageLabel(s.stage)), h("div", { class: "muted small" }, s.main?.title ?? "")] : muted("not placed yet"))),
    h("td", { "data-label": "Topics done" }, wrap(s.stageTopics ? h("span", { class: `heat ${s.mastered === s.stageTopics ? "h2" : s.mastered ? "h1" : "h0"}` }, `${s.mastered} of ${s.stageTopics}`) : muted("–"))),
    h("td", { class: "small", "data-label": "Learning now" }, wrap(s.doing ?? muted("–"))),
    h("td", { class: "small", "data-label": "Needs help" }, wrap(help.length ? h("div", { class: "help-bits" }, ...help) : muted("–"))),
    h("td", { class: "small", "data-label": "Last active" }, wrap(s.lastActive ? ago(s.lastActive) : muted("never"))));
}

function writingQueue(){
  const box=h("div");
  async function refresh(){
    try {
      const rows=await get(withSection("/api/levels/english"));
      box.replaceChildren(h("p",{},rows.length+" responses awaiting review"),...rows.map(row=>{
        const decide=(pass)=>h("button",{onclick:async()=>{
          try {
            await post("/api/levels/english",{student:row.student,id:row.lesson,task:row.task,version:row.version,pass});
            await refresh();
          } catch(e){box.prepend(h("p",{},e.message));}
        }},pass?"Meets task":"Revise");
        return h("article",{class:"card"},h("strong",{},row.name+" · "+row.lesson),
          h("p",{},row.prompt.join(" ")),h("blockquote",{style:"white-space:pre-wrap;overflow-wrap:anywhere"},row.response),
          decide(true),decide(false));
      }));
    } catch(e){box.replaceChildren(h("p",{},e.message));}
  }
  return h("details",{class:"card",ontoggle:e=>{if(e.currentTarget.open) refresh();}},
    h("summary",{},"English practice · Review writing and explanations"),
    h("p",{},"Check meaning, completeness and the target skill. Discuss revisions with the learner."),
    h("button",{onclick:refresh},"Refresh"),box);
}

export async function renderClass(nav) {
  const o = await get(withSection("/api/levels/foundations/overview"));
  const placed = o.students.filter((s) => s.placed).length;
  return h("div", {},
    h("p", { class: "muted small" }, `${placed} of ${o.students.length} students have taken the grammar starting check.`),
    h("details", { class: "card", ontoggle: (e) => {
      const panel = e.currentTarget;
      if (panel.open && panel.childElementCount === 1) panel.append(preview());
    } }, h("summary", { style: "padding:14px;cursor:pointer" }, "Preview English Foundations · A notebook changes hands")),
    h("details", { class: "card", ontoggle: (e) => {
      const panel = e.currentTarget;
      if (panel.open && panel.childElementCount === 1) panel.append(pilot());
    } }, h("summary", { style: "padding:14px;cursor:pointer" }, "Practice English Foundations · F0–F5, reading and writing")),
    writingQueue(),
    needsYou(o, nav),
    card("Students",
      table(["Student", "Level", "Topics done", "Learning now", "Needs help", "Last active"],
        o.students.map((s) => studentRow(s, nav)), "Add students first.", "stack-sm")),
    h("div", { class: "cols-2", style: "margin-top:14px" },
      card("Weakest topics (last 2 weeks)",
        h("p", { class: "muted small", style: "padding:0 12px" }, "Most wrong answers. Good for re-teaching the class."),
        table(["Topic", "Wrong", "Answers"], o.weakTopics.map((t) => h("tr", {}, h("td", {}, t.title),
          h("td", {}, h("span", { class: `heat ${t.rate >= 0.4 ? "h0" : t.rate >= 0.2 ? "h1" : "h2"}` }, pct(t.rate))), h("td", {}, `${t.wrong}/${t.total}`))), "Not enough answers yet.")),
      card("Common mistakes",
        table(["Mistake", "Students"], o.commonMistakes.map((m) => h("tr", {},
          h("td", { class: "small" }, m.say, h("div", { class: "muted" }, `${m.title} · ${m.times} ${m.times === 1 ? "time" : "times"}`)), h("td", {}, m.students))), "No mistakes recorded yet."))));
}
