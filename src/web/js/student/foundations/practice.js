// Quick review (spaced, up to 5 items) and Mixed practice (no hints, earns topic passes).
import { h } from "../../ui.js";
import { celebrate } from "../levels/result.js";
import { sayFor } from "./items.js";
import { offlineBanner } from "./lesson.js";
import { runItems } from "./runner.js";
import { cachedHome, drop, fetchCached, newEid, packKey, sendEvent } from "./store.js";

const TEXT = {
  review: { title: "Quick review", intro: "One question for each topic that is due. Quick reviews keep what you learned from slipping away.",
    empty: "Nothing to review right now. Come back tomorrow." },
  mixed: { title: "Mixed practice", intro: "Questions from different topics, with no hints on screen. Miss at most one per topic to earn a pass.",
    empty: "Mixed practice opens after you finish a topic's story." },
};

function titleOf(id) {
  const home = cachedHome();
  const all = [...(home?.topics ?? []), ...(home?.missions ?? []), ...(home?.shaky ?? [])];
  return all.find((t) => t.id === id)?.title ?? id;
}

export async function playPractice(kind, goHome) {
  const words = TEXT[kind];
  const { data: pack, offline } = await fetchCached(`/${kind}`, packKey(kind));
  const body = h("div");
  const root = h("div", {}, h("div", { class: "toolbar" }, h("button", { onclick: goHome }, "← Back"), h("h2", {}, words.title)),
    offline ? offlineBanner() : null, body);
  if (!pack.items?.length) {
    body.append(h("div", { class: "card" }, h("p", {}, words.empty), h("button", { class: "primary", onclick: goHome }, "Back to LEVELS")));
    return root;
  }
  const items = pack.items;
  body.append(h("div", { class: "card" }, h("p", {}, words.intro)),
    runItems(items, { practice: true, mistakes: pack.mistakes, heading: words.title, onDone: (out) => finish(out) }));

  async function finish(out) {
    const server = await sendEvent({ eid: newEid(), kind, answers: out.answers });
    drop(packKey(kind)); // this set is used up; the next one comes from the server
    const total = out.answers.length;
    const correct = server ? server.correct : out.correct;
    const mastered = (server?.mastered ?? []).map(titleOf);
    const shaky = (server?.codes ?? []).filter((c) => c.startsWith("shaky:")).map((c) => titleOf(c.slice(6)));
    const says = [...new Set(out.graded.filter((g) => !g.correct).map((g) => sayFor(pack.mistakes, items.find((it) => it.key === g.key), g.code)).filter(Boolean))];
    if (correct >= total - 1) celebrate(mastered.length ? 60 : 20);
    body.replaceChildren(h("div", { class: `card result ${correct >= total - 1 ? "passed" : ""}` },
      h("h2", {}, correct === total ? "All correct!" : correct >= total - 1 ? "Nice work!" : "Good effort — keep going"),
      h("div", { class: "row" }, h("span", { class: "stat" }, `${correct} / ${total}`), server ? h("span", { class: "xp-chip" }, `+${server.xp} XP`) : null),
      server ? null : h("p", { class: "small muted" }, "Saved on this phone. It will count when you reconnect."),
      mastered.length ? h("p", { class: "good-text" }, `Mastered: ${mastered.join(", ")} ★`) : null,
      shaky.length ? h("p", {}, `Keep it sharp: ${shaky.join(", ")}. A short drill will lock it in again.`) : null,
      says.length ? h("div", {}, h("strong", { class: "small" }, "Remember:"), h("ul", { class: "lf-says" }, ...says.map((s) => h("li", {}, "💡 ", s)))) : null,
      h("button", { class: "primary", onclick: goHome }, "Back to LEVELS")));
  }
  return root;
}
