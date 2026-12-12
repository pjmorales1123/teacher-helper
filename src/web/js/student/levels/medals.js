// The ten medals and trophies: what earns each, the home row, the Progress list and the "new medal" note.
import { h } from "../../ui.js";
import { awardEl, celebrate } from "../../levels-art/medals.js";

const badge = (d, id) => d.badges.some((b) => b.id === id && b.earned);
const wins = (g) => g?.wins ?? { drills: 0, topics: 0, levels: 0 };

export const MEDALS = [
  { id: "drill-1", name: "First drill set", hint: "Pass a drill set in a grammar topic.", tier: "bronze", glyph: "check", has: (d, g) => wins(g).drills >= 1 },
  { id: "topic-1", name: "First grammar topic", hint: "Master a grammar topic.", tier: "silver", glyph: "book", has: (d, g) => wins(g).topics >= 1 },
  { id: "topic-5", name: "Five grammar topics", hint: "Master five grammar topics.", tier: "gold", glyph: "n5", has: (d, g) => wins(g).topics >= 5 },
  { id: "grammar-level", name: "Grammar level passed", hint: "Pass a grammar Challenge.", kind: "trophy", has: (d, g) => wins(g).levels >= 1 },
  { id: "story-1", name: "First story", hint: "Pass your first story.", tier: "bronze", glyph: "page", has: (d) => badge(d, "first-quest") },
  { id: "story-all", name: "Story, all correct", hint: "Get every question right in a story.", tier: "silver", glyph: "star", has: (d) => badge(d, "perfect-quest") },
  { id: "challenge-all", name: "Reading Challenge, all correct", hint: "Score 100% on a reading Challenge.", kind: "trophy", has: (d) => badge(d, "flawless-challenge") },
  { id: "days-3", name: "3 days in a row", hint: "Practise three days in a row.", tier: "bronze", glyph: "n3", has: (d) => badge(d, "streak-3") },
  { id: "days-7", name: "7 days in a row", hint: "Practise seven days in a row.", tier: "silver", glyph: "n7", has: (d) => badge(d, "streak-7") },
  { id: "rush", name: "Grammar Rush set", hint: "Clear a Grammar Rush set.", tier: "bronze", glyph: "bolt", has: (d) => badge(d, "rush-clear") },
];

export const earnedMedals = (d, g) => MEDALS.filter((m) => m.has(d, g));

/** Small row for the top card: earned medals and a count. */
export function medalRow(earned, onOpen) {
  return h("button", { class: "medal-row", onclick: onOpen, "aria-label": `Medals: ${earned.length} of ${MEDALS.length}` },
    h("span", { class: "medal-count small" }, earned.length ? `Medals ${earned.length} of ${MEDALS.length}` : "No medals yet. Pass a drill set to get your first."),
    earned.length ? h("span", { class: "medal-icons" }, ...earned.map((m) => awardEl(m, 26))) : null);
}

/** Full list for the Progress tab. */
/** Earned medals with their names; the rest folded under one line so the screen stays short. */
export function medalList(earned) {
  const has = new Set(earned.map((m) => m.id));
  const item = (m, got) => h("div", { class: `medal-item ${got ? "earned" : ""}` }, awardEl(m, 36, !got),
    h("div", {}, h("div", { class: "medal-name" }, m.name), got ? null : h("div", { class: "small muted" }, m.hint)));
  const rest = MEDALS.filter((m) => !has.has(m.id));
  return h("div", {},
    earned.length ? h("div", { class: "medal-list" }, ...MEDALS.filter((m) => has.has(m.id)).map((m) => item(m, true)))
      : h("p", { class: "small muted" }, "No medals yet. Pass a drill set to get your first."),
    rest.length ? h("details", { class: "medal-more" }, h("summary", { class: "small" }, `${rest.length} more to earn`),
      h("div", { class: "medal-list" }, ...rest.map((m) => item(m, false)))) : null);
}

/** Medals earned since this device last showed the home screen. The first visit only records them. */
export function newMedals(studentId, earned) {
  const key = `lv-medals:${studentId}`;
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { seen = null; }
  try { localStorage.setItem(key, JSON.stringify(earned.map((m) => m.id))); } catch { /* storage blocked */ }
  if (!Array.isArray(seen)) return [];
  return earned.filter((m) => !seen.includes(m.id));
}

/** A short card that names a new medal, with the burst. */
export function newMedalCard(list) {
  const icon = awardEl(list[0], 44);
  const card = h("div", { class: "card new-medal", role: "status" }, icon,
    h("div", {}, h("div", { class: "upnext-tag" }, list.length === 1 ? "New medal" : `${list.length} new medals`),
      h("strong", {}, list.map((m) => m.name).join(", "))));
  celebrate(icon);
  return card;
}
