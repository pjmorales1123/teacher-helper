// Grammar Rush: home card (sets + play) and the end-of-run screen.
import { get } from "../../api.js";
import { h } from "../../ui.js";
import { awardEl, celebrate } from "../../levels-art/medals.js";
import { playRush } from "./grammar-play.js";

export async function rushCard(swap, home) {
  const g = await get("/api/student/levels/grammar");
  const play = (tier) => swap(playRush(tier, (r) => swap(rushEnd(r, swap, home, play)), home));
  const current = [...g.tiers].reverse().find((t) => t.unlocked) ?? g.tiers[0];
  const open = g.tiers.filter((t) => t.unlocked);
  const locked = g.tiers.length - open.length;
  const capped = g.todayXp >= g.dailyCap;
  return h("div", { class: "card rush-card" },
    h("p", {}, `Fill the blank in 10 sentences. You have ${g.seconds} seconds for each one and ${g.hearts} hearts.`),
    h("button", { class: "primary go", onclick: () => play(current.tier) }, `Play ${current.name}`),
    current.best !== null ? h("p", { class: "small muted center" }, `Your best on ${current.name}: ${current.best} of ${current.size}.`) : null,
    open.length > 1 ? h("div", { class: "rush-tiers" }, ...open.filter((t) => t !== current).map((t) => h("button", {
      class: `rush-tier open ${t.cleared ? "cleared" : ""}`, title: `Play ${t.name}`, onclick: () => play(t.tier) },
      h("span", { class: "small" }, t.name), h("span", { class: "small muted" }, t.best === null ? "not played" : `best ${t.best} of ${t.size}`)))) : null,
    locked ? h("p", { class: "small muted" }, `Score 8 of 10 to open the next set. ${locked} more ${locked === 1 ? "set" : "sets"} to open.`) : null,
    capped ? h("p", { class: "small muted" }, "You have earned today's Rush points. You can still play for practice.") : null,
    g.weakest.length ? h("p", { class: "small muted" }, "Your weak spots: ", g.weakest.map((w) => w.label).join(", "), ".") : null);
}

export function rushEnd(r, swap, home, play) {
  const big = r.cleared && r.firstClear ? awardEl({ tier: "bronze", glyph: "bolt" }, 48) : null;
  if (big) celebrate(big);
  const headline = r.hearts <= 0 ? "No hearts left" : r.cleared ? "Set cleared" : "Good try";
  const line = r.hearts <= 0 ? `You got ${r.score} right before your hearts ran out. Try the set again.`
    : r.cleared ? `${r.score} of ${r.total} correct.${r.unlockedNext ? " The next set is open." : ""}`
      : `${r.score} of ${r.total} correct. Score 8 to clear the set.`;
  const missed = r.review.filter((x) => !x.correct);
  return h("div", {},
    h("div", { class: "toolbar" }, h("button", { onclick: home }, "← Back"), h("h2", {}, "Grammar Rush")),
    h("div", { class: `card result ${r.cleared ? "passed" : "failed"}${big ? " with-award" : ""}` },
      big, h("h2", {}, headline), h("p", {}, line),
      h("p", { class: "small muted" }, `+${r.xp} XP${r.newBest ? " · new best" : ""}${r.capped ? " · today's Rush points are used up" : ""}`),
      h("div", { class: "row", style: "margin-top:12px" },
        h("button", { class: "primary", onclick: () => play(r.unlockedNext ? r.tier + 1 : r.tier) }, r.unlockedNext ? "Play the next set" : "Play again"),
        h("button", { onclick: home }, "Done"))),
    missed.length ? h("details", { class: "card fold" }, h("summary", {}, `Check the ${missed.length} you missed`),
      ...missed.map((x) => h("div", { class: "review-row bad" },
        h("div", {}, x.sentence.replace("___", `[${x.answer}]`)), h("div", { class: "small" }, x.why)))) : null);
}
