// Screens used inside a grammar topic: the hook story, "Learn it", the "Almost" screen and small celebrations.
import { h } from "../../ui.js";
import { celebrate } from "../levels/result.js";
import { emph } from "./bits.js";

export const STAGE_NAMES = ["Starter", "Warrior", "Elite", "Master", "Grandmaster", "Epic", "Legend"];
export const stageLabel = (s) => STAGE_NAMES[s] ?? `Stage ${s}`;

export const offlineBanner = () => h("div", { class: "notice lf-offline" }, "Offline — your answers will sync when you reconnect.");

export function storyCard(topic, compact = false) {
  const s = topic.story;
  if (!s?.text) return null;
  const paras = s.text.split("\n").filter(Boolean).map((p) => h("p", {}, p));
  if (compact) return h("details", { class: "card lf-story" }, h("summary", {}, `Read "${s.title}" again`), ...paras);
  return h("div", { class: "card passage lf-story" }, h("div", { class: "muted small" }, "STORY"), h("h3", {}, s.title), ...paras);
}

export function lessonCard(topic, open = true) {
  const l = topic.lesson ?? {};
  const body = [
    h("p", { class: "lf-rule" }, emph(l.rule)),
    l.filipino ? h("details", { class: "lf-tip" }, h("summary", {}, "🇵🇭 Filipino tip"), h("p", {}, emph(l.filipino))) : null,
    l.examples?.length ? h("div", {}, h("strong", { class: "small" }, "Examples"), h("ul", { class: "lf-examples" }, ...l.examples.map((x) => h("li", {}, emph(x))))) : null,
    l.pair ? h("div", { class: "lf-pair" },
      h("div", { class: "lf-right" }, "✓ ", emph(l.pair.right)),
      h("div", { class: "lf-wrong" }, "✗ ", emph(l.pair.wrong)),
      l.pair.note ? h("p", { class: "small muted" }, emph(l.pair.note)) : null) : null,
  ];
  if (open) return h("div", { class: "card lf-lesson" }, h("div", { class: "muted small" }, "LEARN IT"), h("h3", {}, topic.title), ...body);
  return h("details", { class: "card lf-lesson" }, h("summary", {}, `Learn it: ${topic.title}`), ...body);
}

/** Re-explanations for the mistakes made, then a button. */
export function almostCard(codes, sayOf, text, button, onNext) {
  const says = [...new Set(codes.map(sayOf).filter(Boolean))];
  return h("div", { class: "card lf-almost" },
    h("h2", {}, "Almost — here's the rule again"),
    h("p", {}, text),
    says.length ? h("ul", { class: "lf-says" }, ...says.map((s) => h("li", {}, "💡 ", s))) : null,
    h("button", { class: "primary", onclick: onNext }, button));
}

/** A small win screen. big = true drops more confetti. */
export function winCard(headline, text, buttons, big = false) {
  celebrate(big ? 60 : 20);
  return h("div", { class: "card result passed lf-win" }, h("h2", {}, headline), text ? h("p", {}, text) : null,
    h("div", { class: "row", style: "margin-top:10px" }, ...buttons));
}

/** Level progress: three steps with the current one highlighted. */
export function levelSteps(level) {
  return h("div", { class: "lf-steps" }, ...[1, 2, 3].map((n) => h("span", { class: n < level ? "done" : n === level ? "now" : "" }, `Level ${n}`)),
    h("span", { class: level > 3 ? "now" : "" }, "Story"));
}
