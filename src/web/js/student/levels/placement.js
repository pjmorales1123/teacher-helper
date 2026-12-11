// Placement test: rounds of three items, climbing until a round is failed. Then the grammar placement when it is not done yet.
import { get, post } from "../../api.js";
import { busy, h } from "../../ui.js";
import { grammarPlacement } from "../foundations/placement.js";
import { loadHome } from "../foundations/store.js";
import { itemView } from "./items.js";

/** True (and the grammar placement shown) when grammar still needs placing; the combined result comes at its end. */
async function grammarNext(root, onDone) {
  const g = await loadHome();
  if (!g || g.offline || g.data.placed) return false;
  root.replaceChildren(grammarPlacement(onDone, { afterReading: true }));
  return true;
}

export async function renderPlacement(onDone) {
  const root = h("div");
  async function round() {
    const r = await get("/api/student/levels/placement");
    const views = r.items.map((it) => ({ it, v: itemView(it) }));
    const submit = h("button", { class: "primary", onclick: () => busy(submit, async () => {
      const answers = {};
      for (const { it, v } of views) {
        const a = v.answer();
        if (a === null) throw new Error("Answer all three questions first.");
        answers[it.id] = a;
      }
      const res = await post("/api/student/levels/placement", { answers });
      if (res.done) {
        if (await grammarNext(root, onDone)) return;
        root.replaceChildren(h("div", { class: "card result passed" },
          h("h2", {}, `Rank: ${res.levelName}`),
          h("p", {}, "This is where the quests match you right now. Pass the Challenge to rank up."),
          h("button", { class: "primary", onclick: onDone }, "Open my map")));
      } else {
        await round();
      }
    }) }, "Submit answers");
    root.replaceChildren(
      h("div", { class: "card" }, h("h2", {}, "Where do I start?"),
        h("p", { class: "muted" }, `Round ${r.round}. Answer three quick questions. Get two right to climb to the next round.`)),
      ...views.map(({ v }) => h("div", { class: "card" }, v.el)),
      h("div", { class: "row" }, submit,
        r.round === 1 && h("button", { onclick: async () => { await post("/api/student/levels/placement/skip"); if (!(await grammarNext(root, onDone))) onDone(); } }, "Skip, start at Warrior")));
  }
  await round();
  return root;
}
