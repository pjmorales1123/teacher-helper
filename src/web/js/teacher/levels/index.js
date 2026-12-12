// Teacher LEVELS tab: class progress (default) and the content manager.
import { get, put } from "../../api.js";
import { ago, append, h, wrap } from "../../ui.js";
import { withSection } from "../../section.js";
import { renderContent } from "./content.js";
import { renderGrammarTeacher } from "./grammar.js";
import { renderFoundations } from "../foundations/index.js";
import { renderLevelsStudent } from "./student.js";

export function heat(accuracy, total) {
  const cls = accuracy < 60 ? "h0" : accuracy < 80 ? "h1" : "h2";
  return h("span", { class: `heat ${cls}`, title: `${total} items` }, `${accuracy}%`);
}

function tile(label, value, hint) {
  return h("div", { class: "card" }, h("div", { class: "stat" }, value), h("div", {}, label), hint && h("div", { class: "muted small" }, hint));
}

// Remembers the Grammar sub-view so a section change re-opens it instead of Class progress.
let lastView = "progress";

export async function renderLevelsTeacher() {
  const root = h("div");
  const swap = (p) => Promise.resolve(p).then((n) => root.replaceChildren(n)).catch((e) => root.replaceChildren(h("p", { class: "muted" }, e.message)));
  const home = () => { lastView = "progress"; return swap(renderProgress(swap, home)); };
  await (lastView === "foundations" ? openFoundations(swap, home) : home());
  return root;
}

function openFoundations(swap, home) {
  lastView = "foundations";
  return swap(renderFoundations(subnav("foundations", swap, home)));
}

function subnav(active, swap, home) {
  return h("div", { class: "toolbar" }, h("h2", {}, "LEVELS"),
    h("nav", { class: "tabs sub" },
      h("button", { class: active === "progress" ? "active" : "", onclick: home }, "Class"),
      h("button", { class: active === "foundations" ? "active" : "", onclick: () => openFoundations(swap, home) }, "Grammar"),
      h("button", { class: active === "content" ? "active" : "", onclick: () => swap(renderContent(swap, home)) }, "Stories"),
      h("button", { class: active === "grammar" ? "active" : "", onclick: () => { lastView = "progress"; swap(renderGrammarTeacher(subnav("grammar", swap, home))); } }, "Grammar Rush")));
}

const muted = (t) => h("span", { class: "muted" }, t);


/** One short "needs help" note per student, most urgent first. */
function needsHelp(gs) {
  if (!gs) return muted("–");
  const bits = [];
  if (gs.flags) bits.push(h("span", { class: "badge missing" }, `${gs.flags} to check`));
  if (gs.stuck.length) bits.push(h("span", { class: "fchip shaky", title: gs.stuck.join(", ") }, gs.stuck.length === 1 ? `stuck: ${gs.stuck[0]}` : `stuck on ${gs.stuck.length} topics`));
  if (gs.missions.length) bits.push(h("span", { class: "small muted" }, `${gs.missions.length} catch-up topic${gs.missions.length === 1 ? "" : "s"}`));
  return bits.length ? h("div", { class: "help-bits" }, ...bits) : muted("–");
}

async function renderProgress(swap, home) {
  const [o, meta, g] = await Promise.all([get(withSection("/api/levels/overview")), get("/api/levels/meta"),
    get(withSection("/api/levels/foundations/overview")).catch(() => null)]);
  const root = h("div", {}, subnav("progress", swap, home));
  const byId = new Map((g?.students ?? []).map((s) => [s.id, s]));
  const board = h("input", { type: "checkbox", checked: meta.leaderboard, onchange: async () => {
    const r = await put("/api/levels/settings", { leaderboard: board.checked }); board.checked = r.leaderboard;
  } });
  const placed = o.students.filter((s) => s.placed && byId.get(s.id)?.placed !== false).length;
  const toCheck = (g?.flags.length ?? 0) + (g?.stuck.length ?? 0);
  const checkTile = h("div", { class: "card" }, h("div", { class: "stat" }, toCheck), h("div", {}, "to check"),
    h("div", { class: "muted small" }, toCheck ? `${g.flags.length} signal${g.flags.length === 1 ? "" : "s"} · ${g.stuck.length} stuck` : "nothing right now"),
    toCheck ? h("button", { style: "margin-top:8px", onclick: () => openFoundations(swap, home) }, "Open") : null);
  const level = (s, gs) => {
    if (!s.placed) return muted("not placed yet");
    const m = gs?.main;
    return m ? [h("span", { class: "nowrap" }, m.name), h("div", { class: "muted small" }, m.title)] : s.levelName;
  };
  const workingOn = (s, gs) => gs?.doing ? [gs.doing, h("div", { class: "muted small" }, "grammar")]
    : s.placed ? [`${s.mastered} of ${s.skillsTotal} reading skills`, h("div", { class: "muted small" }, "stories")] : muted("–");
  append(root,
    h("div", { class: "grid tiles-3", style: "margin-bottom:14px" },
      tile("placed", `${placed} of ${o.students.length}`, "took the starting checks"),
      tile("active this week", o.activeThisWeek, "practised at least once"),
      checkTile),
    h("div", { class: "card table-wrap" },
      o.students.length ? h("table", { class: "stack-sm" }, h("thead", {}, h("tr", {}, ...["Student", "Level", "Working on", "Needs help", "Last active"].map((t) => h("th", {}, t)))),
        h("tbody", {}, ...o.students.map((s) => { const gs = byId.get(s.id); return h("tr", {},
          h("td", { class: "cell-head" }, h("a", { href: "#", onclick: (e) => { e.preventDefault(); swap(renderLevelsStudent(s.id, home)); } }, s.name), h("div", { class: "muted small" }, s.section)),
          h("td", { "data-label": "Level" }, wrap(level(s, gs))),
          h("td", { class: "small", "data-label": "Working on" }, wrap(workingOn(s, gs))),
          h("td", { class: "small", "data-label": "Needs help" }, wrap(needsHelp(gs))),
          h("td", { class: "small", "data-label": "Last active" }, wrap(s.lastActive ? ago(s.lastActive) : muted("never")))); })))
        : h("p", { class: "muted", style: "padding:12px" }, "Add students first.")),
    h("details", { class: "card fold", style: "margin-top:14px" }, h("summary", {}, "Reading skills for the class"),
      o.skills.length ? h("div", { class: "table-wrap" }, h("table", {}, h("thead", {}, h("tr", {}, ...["Skill", "Accuracy", "Answers"].map((t) => h("th", {}, t)))),
        h("tbody", {}, ...o.skills.map((s) => h("tr", {}, h("td", {}, s.label), h("td", {}, heat(s.accuracy, s.total)), h("td", {}, s.total))))))
        : h("p", { class: "muted", style: "padding:0 16px 14px" }, "No story questions answered yet.")),
    h("details", { class: "card fold" }, h("summary", {}, "Settings"),
      h("p", { class: "small", style: "padding:0 16px 14px" }, h("label", { class: "row", style: "font-weight:400;display:inline-flex" }, board, " Show students the weekly XP board for their section. Levels are never shown to classmates."))));
  return root;
}
