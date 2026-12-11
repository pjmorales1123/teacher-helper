// Teacher Grammar Foundations: the "Grammar" sub-view of the LEVELS tab, with its own small nav.
import { h } from "../../ui.js";
import { renderLevelsStudent } from "../levels/student.js";
import { renderBank } from "./bank.js";
import { renderClass } from "./class.js";
import { renderSettings } from "./settings.js";
import { renderStudent } from "./student.js";
import { renderTopic } from "./topic.js";

/** levelsNav is the LEVELS sub-nav (Class progress, Quests, Grammar Rush, Grammar). */
export async function renderFoundations(levelsNav) {
  const body = h("div");
  const buttons = {};
  const tabs = h("nav", { class: "tabs sub" });
  const go = (tab, p) => {
    for (const [k, b] of Object.entries(buttons)) b.className = k === tab ? "active" : "";
    body.replaceChildren(h("p", { class: "muted" }, "Loading…"));
    return Promise.resolve(p).then((n) => { body.replaceChildren(n); window.scrollTo(0, 0); })
      .catch((e) => body.replaceChildren(h("p", { class: "muted" }, e.message)));
  };
  const nav = {
    class: () => go("class", renderClass(nav)),
    student: (id) => go("class", renderStudent(id, nav)),
    readingStudent: (id) => go("class", renderLevelsStudent(id, () => nav.student(id))),
    settings: () => go("settings", renderSettings(nav)),
    bank: () => go("bank", renderBank(nav)),
    topic: (id) => go("bank", renderTopic(id, nav)),
  };
  for (const [k, label] of [["class", "Class"], ["settings", "Settings"], ["bank", "Drill bank"]]) {
    buttons[k] = h("button", { onclick: () => nav[k]() }, label);
    tabs.append(buttons[k]);
  }
  await nav.class();
  return h("div", {}, levelsNav,
    h("div", { class: "toolbar fhead" }, h("h3", {}, "Grammar Foundations"), tabs),
    body);
}
