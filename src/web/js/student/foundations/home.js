// The Grammar path card on the LEVELS home, and the screen to show when LEVELS is opened offline.
import { h } from "../../ui.js";
import { logoEl } from "../../levels-art/index.js";
import { offlineBanner } from "./lesson.js";
import { grammarPlacement } from "./placement.js";
import { playPractice } from "./practice.js";
import { playTest } from "./test.js";
import { playTopic } from "./topic.js";
import { cachedHome, outbox } from "./store.js";

const STATE = {
  new: () => ["○", "New"],
  learning: (t) => ["◐", `Learning · level ${t.gateLevel} of 3`],
  story: () => ["📖", "Back to the story"],
  practice: (t) => ["⟳", `Practising · passes ${t.passes} of 3`],
  mastered: () => ["★", "Mastered"],
  shaky: () => ["⚠", "Keep it sharp"],
};
const stateOf = (t) => (STATE[t.state] ?? STATE.new)(t);

/** Opens what a `next` step (or any button on the card) points to. */
export function openStep(kind, topic, fh, ctx) {
  const { swap, home } = ctx;
  if (kind === "placement") return swap(grammarPlacement(home));
  if (kind === "review" || kind === "mixed") return swap(playPractice(kind, home));
  if (kind === "checkpoint" || kind === "challenge") return swap(playTest(kind, fh, home));
  if (topic) return swap(playTopic(topic, home, kind));
  return undefined;
}

const topicBtn = (t, fh, ctx, kind = "topic") => h("button", { class: `lf-node ${t.state}`, onclick: () => openStep(kind, t.id, fh, ctx) },
  h("span", { class: "lf-ico" }, stateOf(t)[0]), h("span", { class: "lf-node-title" }, t.title), h("span", { class: "small muted" }, stateOf(t)[1]));

/** ctx: { swap, home, levelName, offline } */
export function grammarCard(fh, ctx) {
  const head = h("div", { class: "row" }, h("h3", {}, "📘 Grammar path"),
    fh.placed ? h("span", { class: "chip" }, `Stage: ${fh.stageName}`) : null,
    fh.placed ? h("span", { class: "muted small right" }, `${fh.xpToday} grammar XP today`) : null);
  const card = h("div", { class: "card lf-card" }, head, ctx.offline ? offlineBanner() : null);
  const waiting = outbox().length;
  if (waiting && !ctx.offline) card.append(h("p", { class: "muted small" }, `${waiting} saved answer set${waiting > 1 ? "s" : ""} waiting to sync.`));
  if (!fh.placed) {
    card.append(h("p", {}, "Find your grammar starting point (about 5 minutes). Then your grammar lessons start at the right place."),
      h("button", { class: "primary lf-big", onclick: () => openStep("placement", null, fh, ctx) }, "Find my starting point"));
    return card;
  }
  const p = fh.parts ?? {};
  if (p.reading && !p.grammar) card.append(h("div", { class: "notice" }, `Reading part of the ${ctx.levelName ?? ""} Challenge passed. Pass the grammar part to rank up.`));
  const n = fh.next;
  if (ctx.noNext && n && n.kind !== "done") { /* the LEVELS home shows it in its Up next card */ }
  else card.append(n && n.kind !== "done"
    ? h("button", { class: "primary lf-big", onclick: () => openStep(n.kind, n.topic, fh, ctx) }, h("span", { class: "muted small lf-next" }, "NEXT UP"), n.label.replace(/\b1 items\b/, "1 item"))
    : h("p", { class: "small" }, fh.written ? "All grammar here is done for now. Quick reviews will come back to keep it sharp." : "You are past the grammar lessons written so far. Quick reviews keep your skills sharp."));
  if (fh.topics.length) card.append(h("div", { class: "lf-path" }, ...fh.topics.map((t) => topicBtn(t, fh, ctx))));

  const extras = h("div", { class: "lf-extras" });
  if (fh.missions.length) extras.append(h("div", {}, h("strong", { class: "small" }, "🛠 Foundation missions"), ...fh.missions.map((t) => topicBtn(t, fh, ctx, "mission"))));
  if (fh.shaky.length) extras.append(h("div", {}, h("strong", { class: "small" }, "⚠ Keep it sharp"), ...fh.shaky.map((t) => topicBtn(t, fh, ctx, "keep-sharp"))));
  const row = h("div", { class: "row lf-actions" });
  if (fh.reviewDue) row.append(h("button", { onclick: () => openStep("review", null, fh, ctx) }, `Review: ${fh.reviewDue} due`));
  if (fh.topics.some((t) => t.state === "practice")) row.append(h("button", { onclick: () => openStep("mixed", null, fh, ctx) }, "Mixed practice"));
  if (fh.checkpoint) row.append(h("button", { class: "lf-check", onclick: () => openStep("checkpoint", null, fh, ctx) }, `${fh.checkpoint.stageName} Checkpoint`));
  extras.append(row, challengeLine(fh, ctx));
  card.append(extras);
  return card;
}

function challengeLine(fh, ctx) {
  const c = fh.challenge;
  if (!fh.written || !c) return null;
  if (!c.open) return h("p", { class: "small muted" }, `🔒 Master ${c.topicsLeft} more topic${c.topicsLeft === 1 ? "" : "s"} to open the ${fh.stageName} Challenge.`);
  if (c.triedToday && !fh.pinRequired) return h("p", { class: "small" }, "⚔ You tried the Challenge today. Try again tomorrow, or in class with your teacher's PIN.");
  return h("div", { class: "row" }, h("span", { class: "small" }, `⚔ The ${fh.stageName} Challenge is open.`),
    h("button", { class: "primary", onclick: () => openStep("challenge", null, fh, ctx) }, "Take the Challenge"));
}

/** LEVELS when the server cannot be reached: the cached grammar path so the current topic can go on. */
export function offlineLevels(swap, home) {
  const fh = cachedHome();
  return h("div", {}, h("div", { class: "toolbar" }, h("h2", { class: "lv-logo" }, logoEl(26), "LEVELS"), h("button", { class: "right", onclick: home }, "Try again")),
    fh ? grammarCard(fh, { swap, home, offline: true })
      : h("div", { class: "card" }, h("p", {}, "You are offline. Open LEVELS once while connected, and your grammar lessons will work offline after that.")));
}
