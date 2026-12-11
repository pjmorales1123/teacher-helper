// Small shared helpers for Grammar Foundations screens.
import { h } from "../../ui.js";

export const tx = (c) => (typeof c === "string" ? c : c?.t ?? "");
export const okText = (list) => tx(list?.find((c) => c?.ok));

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Renders *word* as bold, everything else as text. */
export function emph(text) {
  return String(text ?? "").split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? h("strong", {}, part) : part));
}

export const promptEl = (item) => h("p", { class: "prompt" }, ...String(item.prompt).split("\n").flatMap((l, i) => (i ? [h("br"), l] : [l])));
