// Placement test: rounds of three items, climbing until a round is failed. Then the grammar placement when it is not done yet.
import { get, post } from "../../api.js";
import { busy, h } from "../../ui.js";
import { grammarPlacement } from "../foundations/placement.js";
import { loadHome } from "../foundations/store.js";
import { itemView } from "./items.js";

/** True (and the grammar placement shown) when grammar still needs placing; the combined result comes at its end. */
async function grammarNext(root, onDone, onStep) {
  const g = await loadHome();
  if (!g || g.offline || g.data.placed) return false;
  onStep?.(2);
  root.replaceChildren(grammarPlacement(onDone, { afterReading: true, onStep }));
  return true;
}

/** Reading placement, one question at a time; each round climbs a level while two of three are right. */
export async function renderPlacement(onDone, onStep) {
  const root = h("div");
  const finish = async (res) => {
    if (await grammarNext(root, onDone, onStep)) return;
    root.replaceChildren(h("div", { class: "card result passed view-in" },
      h("h2", {}, `You start at ${res.levelName}`),
      h("p", {}, "Your stories now match your reading. Pass the Challenge to move up a level."),
      h("button", { class: "primary", onclick: onDone }, "Open my LEVELS")));
  };
  async function round() {
    const r = await get("/api/student/levels/placement");
    const views = r.items.map((it) => ({ it, v: itemView(it) }));
    let i = 0;
    const show = () => {
      const { v } = views[i];
      const last = i === views.length - 1;
      const msg = h("p", { class: "form-msg small" });
      const next = h("button", { class: "primary", onclick: () => {
        if (v.answer() === null) { msg.textContent = "Pick an answer first."; return; }
        if (!last) { i++; show(); return; }
        busy(next, async () => {
          const answers = {};
          for (const x of views) answers[x.it.id] = x.v.answer();
          const res = await post("/api/student/levels/placement", { answers });
          if (res.done) await finish(res); else await round();
        });
      } }, last ? "Check my answers" : "Next");
      const skip = r.round === 1 && i === 0 && h("button", { onclick: async () => {
        await post("/api/student/levels/placement/skip");
        if (!(await grammarNext(root, onDone, onStep))) onDone();
      } }, "Skip");
      root.replaceChildren(h("div", { class: "view-in" },
        h("div", { class: "q-progress" },
          h("div", { class: "bar" }, h("div", { class: "fill", style: `width:${Math.round((100 * (i + 1)) / views.length)}%` })),
          h("span", { class: "q-count" }, `Round ${r.round} · ${i + 1} of ${views.length}`)),
        h("div", { class: "card q-card" }, v.el, msg, h("div", { class: "q-actions" }, next, skip))));
    };
    show();
  }
  await round();
  return root;
}
