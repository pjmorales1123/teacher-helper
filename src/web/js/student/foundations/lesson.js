// Screens used inside a grammar topic: the hook story, "Learn it", the "Not yet" screen and the pass screen.
import { h } from "../../ui.js";
import { awardEl, celebrate } from "../../levels-art/medals.js";
import { emph } from "./bits.js";

export const STAGE_NAMES = ["Level 1", "Level 2", "Level 3", "Level 4", "Level 5", "Level 6", "Level 7"];
export const stageLabel = (s) => STAGE_NAMES[s] ?? `Level ${s + 1}`;

export const offlineBanner = () => h("div", { class: "notice lf-offline" }, "Offline. Your answers will be saved when you reconnect.");

export function storyCard(topic, compact = false) {
  const s = topic.story;
  if (!s?.text) return null;
  const paras = s.text.split("\n").filter(Boolean).map((p) => h("p", {}, p));
  if (compact) return h("details", { class: "card lf-story" }, h("summary", {}, `Read "${s.title}" again`), ...paras);
  return h("div", { class: "card passage lf-story" }, h("div", { class: "muted small" }, "Story"), h("h3", {}, s.title), ...paras);
}

export function lessonCard(topic, open = true) {
  const l = topic.lesson ?? {};
  const body = [
    h("p", { class: "lf-rule" }, emph(l.rule)),
    l.filipino ? h("details", { class: "lf-tip" }, h("summary", {}, "Filipino tip"), h("p", {}, emph(l.filipino))) : null,
    l.examples?.length ? h("div", {}, h("strong", { class: "small" }, "Examples"), h("ul", { class: "lf-examples" }, ...l.examples.map((x) => h("li", {}, emph(x))))) : null,
    l.pair ? h("div", { class: "lf-pair" },
      h("div", { class: "lf-right" }, "✓ ", emph(l.pair.right)),
      h("div", { class: "lf-wrong" }, "✗ ", emph(l.pair.wrong)),
      l.pair.note ? h("p", { class: "small muted" }, emph(l.pair.note)) : null) : null,
  ];
  if (open) return h("div", { class: "card lf-lesson" }, h("div", { class: "muted small" }, "The rule"), h("h3", {}, topic.title), ...body);
  return h("details", { class: "card lf-lesson" }, h("summary", {}, `The rule: ${topic.title}`), ...body);
}

/** Re-explanations for the mistakes made, then a button. */
export function almostCard(codes, sayOf, text, button, onNext) {
  const says = [...new Set(codes.map(sayOf).filter(Boolean))];
  return h("div", { class: "card lf-almost" },
    h("h2", {}, "Not yet. Here is the rule again"),
    h("p", {}, text),
    says.length ? h("ul", { class: "lf-says" }, ...says.map((s) => h("li", {}, s))) : null,
    h("button", { class: "primary", onclick: onNext }, button));
}

/** The screen after a pass: what happened and what to do next. */
export function winCard(headline, text, buttons, award = null) {
  const icon = award ? awardEl(award, 48) : null;
  if (icon) celebrate(icon);
  return h("div", { class: `card result passed lf-win${icon ? " with-award" : ""}` }, icon, h("h2", {}, headline), text ? h("p", {}, text) : null,
    h("div", { class: "row", style: "margin-top:10px" }, ...buttons));
}

/** Drill progress: three steps with the current one highlighted. */
export function levelSteps(level) {
  return h("div", { class: "lf-steps" }, ...[1, 2, 3].map((n) => h("span", { class: n < level ? "done" : n === level ? "now" : "" }, `Drill ${n}`)),
    h("span", { class: level > 4 ? "done" : level === 4 ? "now" : "" }, "Story"));
}
