// Student detail cards: placement line, top mistakes, recent tests, rank parts, flag history.
import { h } from "../../ui.js";
import { STAGE_NAMES, card, day, flagCard, table } from "./common.js";

/** One line about the grammar placement from the stored placement record. */
export function placementText(d) {
  const p = d.placement ?? {};
  const rounds = Array.isArray(p.rounds) ? p.rounds : [];
  const path = rounds.map((r) => `${STAGE_NAMES[r.stage] ?? r.stage} ${r.correct}/4`).join(" → ");
  if (!d.placed) return rounds.length ? `Placement in progress: ${path}` : "Takes the grammar placement next time they open LEVELS.";
  if (!rounds.length) return "Grammar level set by hand (no placement record).";
  const missed = [...new Set(p.missed ?? [])].map((id) => d.topics.find((t) => t.id === id)?.title).filter(Boolean);
  return `Placement: ${path}.${missed.length ? ` Missed: ${missed.join(", ")}.` : ""}`;
}

export function mistakesCard(d) {
  return card("Top mistakes (last 30 days)",
    table(["Mistake", "Times"], d.mistakes.slice(0, 5).map((m) => h("tr", {},
      h("td", { class: "small" }, m.say, h("div", { class: "muted" }, m.title)), h("td", {}, m.times))), "No mistakes recorded."),
    d.mistakes.length > 5 ? h("details", { class: "fold-inline" }, h("summary", { class: "small muted" }, `${d.mistakes.length - 5} more`),
      table(["Mistake", "Times"], d.mistakes.slice(5).map((m) => h("tr", {},
        h("td", { class: "small" }, m.say, h("div", { class: "muted" }, m.title)), h("td", {}, m.times))), "")) : null);
}

export function testsCard(d) {
  return card("Recent Challenges and check-ups",
    table(["When", "Test", "Score", ""], d.tests.map((t) => h("tr", {},
      h("td", { class: "small" }, day(t.finished_at ?? t.started_at)),
      h("td", {}, `${STAGE_NAMES[t.stage] ?? t.stage} ${t.kind === "challenge" ? "Challenge" : "check-up"}`),
      h("td", {}, t.score === null ? h("span", { class: "muted" }, "not finished") : `${t.score}/${t.total}`),
      h("td", {}, t.passed === null ? "" : h("span", { class: `badge ${t.passed ? "checked" : "missing"}` }, t.passed ? "passed" : "not yet")))),
    "No tests taken yet."));
}

const HOW = { placement: "from placement", test: "passed the Challenge", teacher: "set by you" };

/** Each rank's Challenge has a reading part and a grammar part; both move the student up. */
export function partsCard(d) {
  const ranks = new Map();
  for (const p of d.parts) ranks.set(p.rank, { ...(ranks.get(p.rank) ?? {}), [p.part]: p });
  const cell = (p) => (p ? h("span", { class: "small" }, "✓ ", HOW[p.how] ?? p.how, h("div", { class: "muted" }, p.day)) : h("span", { class: "muted small" }, "not yet"));
  return card("Level Challenge parts",
    h("p", { class: "muted small", style: "padding:0 12px" }, "A student moves up a level when both parts of that level's Challenge are done (unless you turn grammar off in Settings)."),
    table(["Level Challenge", "Reading", "Grammar"], [...ranks].map(([r, x]) => h("tr", {},
      h("td", {}, STAGE_NAMES[r] ?? r), h("td", {}, cell(x.reading)), h("td", {}, cell(x.grammar)))), "No parts passed yet."));
}

export function flagsCard(d, reload) {
  const flags = d.flags.map((f) => ({ ...f, name: d.student.name }));
  return h("div", { class: "card" }, h("h3", {}, "Flags"),
    h("p", { class: "muted small" }, "Signals only. Nothing was taken from the student; you decide what to do."),
    flags.length ? h("div", { class: "fflags" }, ...flags.map((f) => flagCard(f, reload))) : h("p", { class: "muted" }, "No flags."));
}
