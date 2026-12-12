// Result screen after a quest or challenge.
import { h } from "../../ui.js";
import { awardEl, celebrate } from "../../levels-art/medals.js";
import { slots, stateText } from "./cards.js";
import { starsEl } from "./items.js";

const BADGE_NAMES = {};

/** Grammar questions inside reading quests carry skill "g:<topic>": students just see "Grammar". */
export const skillLabel = (skill) => (String(skill).startsWith("g:") ? "Grammar" : String(skill).replace("-", " "));
export function rememberBadges(list) { for (const b of list) BADGE_NAMES[b.id] = b.name; }

/** The evidence row as a mastery-like object for the slot renderer (passes after this attempt). */
function evidenceView(e) {
  const passed = Array.from({ length: e.passesAfter }, (_, i) => ({ passed: true, noHint: i === e.passesAfter - 1 ? e.noHint && e.passed : false, title: "", correct: 0, total: 0 }));
  return { evidence: passed, need: e.need, state: e.state, passes: e.passesAfter, noHintPass: passed.some((x) => x.noHint), sharp: false };
}
const failedFocus = (q, r) => q.tip && r.evidence.some((e) => e.focus && !e.passed);

export function renderResult(q, r, goHome, replay, playOther) {
  const pct = Math.round((100 * r.score) / r.total);
  const headline = r.leveledUp ? `You moved up to ${r.main?.name ?? r.levelName}.`
    : r.passed ? (q.kind === "challenge" ? "Challenge passed." : "Story passed.") : "Not passed yet. You can try it again.";
  const big = r.leveledUp || (q.kind === "challenge" && r.passed) ? awardEl({ kind: "trophy" }, 52) : null;
  if (big) celebrate(big);
  const reviewRows = q.items.map((item, i) => {
    const rv = r.review[i];
    return h("div", { class: `review-row ${rv.correct ? "good" : "bad"}` },
      h("div", {}, h("strong", {}, `${i + 1}. `), item.prompt.split("\n")[0]),
      h("div", { class: "small" }, rv.correct ? "✓ " : "✗ ", rv.why));
  });
  return h("div", {},
    h("div", { class: "toolbar" }, h("button", { onclick: goHome }, "← Back"), h("h2", {}, q.title)),
    h("div", { class: `card result ${r.passed ? "passed" : "failed"}${big ? " with-award" : ""}` },
      big, h("h2", {}, headline),
      h("div", { class: "row" },
        h("span", { class: "stat" }, `${r.score} / ${r.total}`), h("span", { class: "muted" }, `${pct}%`),
        q.kind === "quest" && starsEl(r.stars), h("span", { class: "xp-chip" }, `+${r.xp} XP`)),
      h("p", { class: "small muted" }, [r.firstPass && "First pass: +25 XP. ", r.combo > 0 && `Answers in a row: +${r.combo} XP. `, pct === 100 && "Every answer correct."].filter(Boolean).join("")),
      r.grammarPartNeeded ? h("div", { class: "notice" }, "Reading Challenge passed. Pass the grammar Challenge too, and you move up a level.") : null,
      r.practiceRun ? h("p", { class: "small muted" }, "Practice run: you already passed this story today, so it adds no XP or evidence. A fresh text does.") : null,
      r.evidence.length ? h("div", { class: "skills-up" }, ...r.evidence.map((e) => h("div", { class: `skill-row ${e.state}` },
        h("span", { class: "skill-name" }, e.label, h("span", { class: "muted small" }, ` ${e.correct}/${e.total}${e.noHint ? " · no hint" : ""}`)),
        h("span", { class: `small ${e.passed ? "good-text" : "bad-text"}` }, e.passed ? "✓ counts" : "✗ not yet"),
        slots(evidenceView(e)), h("span", { class: "small skill-state" }, e.justMastered ? "mastered" : stateText(evidenceView(e)))))) : null,
      failedFocus(q, r) ? h("div", { class: "card tip reteach" }, h("div", { class: "muted small" }, "Read the strategy again"),
        h("strong", {}, q.tip.title), h("p", { class: "tip-text" }, q.tip.text)) : null,
      q.kind === "challenge" && !r.passed && h("p", { class: "small" }, "You need 80% to pass. Practise the skills below, then try the Challenge again."),
      r.practice.length ? h("div", { class: "practice" }, ...r.practice.map((p) => h("div", { class: "row small", style: "margin-top:6px" },
        h("span", {}, `${skillLabel(p.skill)} (${p.accuracy}%): try a different story → `),
        ...p.quests.slice(0, 2).map((x) => h("button", { class: "mini", onclick: () => playOther(x.id) }, x.title))))) : null,
      h("div", { class: "row", style: "margin-top:12px" },
        h("button", { class: "primary", onclick: goHome }, "Back to LEVELS"),
        h("button", { onclick: replay }, "Play again"))),
    h("div", { class: "card" }, h("h3", {}, "Review"), ...reviewRows));
}
