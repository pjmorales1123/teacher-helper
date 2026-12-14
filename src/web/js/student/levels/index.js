import { english } from "../foundations/english.js";
// LEVELS home: one level, one next step, and a short list of other places. Each place is its own screen.
import { get } from "../../api.js";
import { append, h, loadingEl, withWaiting } from "../../ui.js";
import { skillsCard } from "./cards.js";
import { earnedMedals, medalList, newMedals } from "./medals.js";
import { awardEl } from "../../levels-art/medals.js";
import { LEVEL_TITLES } from "./level-titles.js";
import { rushCard } from "./grammar.js";
import { starsEl } from "./items.js";
import { renderPlacement } from "./placement.js";
import { playQuest } from "./play.js";
import { rememberBadges } from "./result.js";
import { renderReview } from "./review.js";
import { grammarCard, offlineLevels, openStep } from "../foundations/home.js";
import { isOffline, loadHome } from "../foundations/store.js";

/** The LEVELS tab: one persistent container whose content is swapped between screens. */
export async function renderLevels() {
  const root = h("div");
  const swap = (p) => withWaiting(Promise.resolve(p), () => root.replaceChildren(loadingEl()))
    .then((n) => root.replaceChildren(n)).catch((e) => root.replaceChildren(h("p", { class: "muted" }, e.message)));
  const home = () => swap(renderHome(swap, home));
  await home();
  return root;
}

/** The one thing to do next: grammar first when it is waiting, else the next story, else words. */
function nextStep(d, g, play, swap, home, gctx) {
  const fh = g?.data;
  if (fh && !fh.placed) return { tag: "Start here", title: "Find your grammar starting point", text: "About 5 minutes.", go: "Start", run: () => openStep("placement", null, fh, gctx) };
  if (fh?.next && fh.next.kind !== "done") {
    const catchUp = fh.next.kind === "mission";
    const review = fh.next.kind === "review";
    const count = review ? Number(fh.next.label.match(/\d+/)?.[0] ?? 0) : 0;
    // A topic already under way says where the student left off.
    const row = fh.next.kind === "topic" ? (fh.topics ?? []).find((t) => t.id === fh.next.topic) : null;
    const resume = row && (row.state === "story" || (row.state === "learning" && row.gateLevel > 1));
    const mixed = fh.next.kind === "mixed";
    return { tag: resume ? "In progress" : catchUp ? "Next: catch-up topic" : review ? "Next" : mixed ? "Next" : fh.next.kind === "keep-sharp" ? "Next: a topic to review" : fh.next.kind === "checkpoint" ? "Next: check-up" : "Next grammar topic",
      title: review ? "Quick review" : fh.next.label.replace(/^(Catch-up topic|Review): /, ""),
      text: resume ? (row.state === "story" ? "Last step: questions about the story." : `Drill ${row.gateLevel} of 3 is next.`)
        : review ? `${count} question${count === 1 ? "" : "s"} on topics you learned before.`
          : mixed ? "Questions from the topics you have learned, all mixed together."
            : catchUp ? "An earlier topic to practise first." : null,
      go: resume ? "Continue" : "Start", run: () => openStep(fh.next.kind, fh.next.topic, fh, gctx) };
  }
  const n = d.map.nextUp;
  if (n) return { tag: n.skill === null ? "Next: Reading Challenge" : "Next story", title: n.title.replace(/^Reading Challenge: /, ""), text: n.skill === null ? "Score 80% to pass." : null, go: n.skill === null ? "Start the Challenge" : "Read the story", run: () => play(n.questId) };
  if (d.dueWords) return { tag: "Next: words", title: `Word review: ${d.dueWords} due`, text: null, go: "Review words", run: () => swap(renderReview(home)) };
  return null;
}

function nextCard(step) {
  if (!step) return h("div", { class: "upnext" }, h("div", { class: "upnext-tag" }, "Nothing due"), h("h3", {}, "You are done for today"), h("p", {}, "New stories and reviews come tomorrow."));
  return h("div", { class: "upnext" },
    h("div", { class: "upnext-tag" }, step.tag), h("h3", {}, step.title), step.text ? h("p", {}, step.text) : null,
    h("button", { class: "primary go", onclick: step.run }, step.go));
}

/** What is left before the next level, in one sentence, plus a bar. The rules stay on the server. */
function levelProgress(d, fh) {
  const main = d.main;
  if (main.number >= 7 && d.map.challenge?.passed) return { text: "You are at the top level. Keep your skills sharp with reviews.", pct: 100 };
  const rTotal = d.map.skills.length, rDone = d.map.skills.filter((s) => s.mastered).length;
  const parts = fh?.parts ?? {};
  const gCount = fh?.placed && fh.written && (parts.grammarNeeded ?? true) && !parts.grammar;
  const gTotal = gCount ? fh.topics.length : 0, gDone = gCount ? fh.topics.filter((t) => t.state === "mastered").length : 0;
  // A topic in practice is most of the way there, so it moves the bar halfway.
  const gHalf = gCount ? fh.topics.filter((t) => t.state === "practice").length / 2 : 0;
  const pct = Math.round((100 * (rDone + gDone + gHalf)) / Math.max(1, rTotal + gTotal));
  const next = `Level ${main.number + 1}`;
  if (main.number === 1) return { text: `Finish ${gTotal - gDone} more grammar topic${gTotal - gDone === 1 ? "" : "s"}, then pass the grammar Challenge to reach ${next}.`, pct };
  const left = [];
  if (rDone < rTotal) left.push(`${rTotal - rDone} reading skill${rTotal - rDone === 1 ? "" : "s"}`);
  if (gDone < gTotal) left.push(`${gTotal - gDone} grammar topic${gTotal - gDone === 1 ? "" : "s"}`);
  return { text: left.length ? `To reach ${next}: ${left.join(" and ")} to go, then the Challenge.` : `Pass the Challenge to reach ${next}.`, pct };
}

function grammarNote(topics) {
  const done = topics.filter((t) => t.state === "mastered").length;
  const practice = topics.filter((t) => t.state === "practice").length;
  return `${done} of ${topics.length} done${practice ? `, ${practice} in practice` : ""}`;
}

function quietMedal(list) {
  return h("div", { class: "new-medal quiet", role: "status" }, awardEl(list[0], 28),
    h("span", { class: "small" }, list.length === 1 ? `New medal: ${list[0].name}` : `${list.length} new medals: ${list.map((m) => m.name).join(", ")}`));
}

/** A screen under the home with a Back button. */
function subScreen(title, home, ...kids) {
  return h("div", { class: "view-in" }, h("div", { class: "toolbar" }, h("button", { onclick: home }, "← Back"), h("h2", {}, title)), ...kids);
}

const moreRow = (label, note, onclick) => h("button", { class: "more-row", onclick },
  h("span", { class: "more-label" }, label), note ? h("span", { class: "muted small" }, note) : null, h("span", { class: "more-go", "aria-hidden": "true" }, "›"));

async function renderHome(swap, home) {
  const root = h("div");
  let d, grammar;
  try {
    [d, grammar] = await Promise.all([get("/api/student/levels/home"), loadHome()]);
  } catch (e) {
    if (isOffline(e)) return offlineLevels(swap, home);
    throw e;
  }
  rememberBadges(d.badges);
  if (!d.placed) {
    const step = h("div", { class: "upnext" }, h("div", { class: "upnext-tag" }, "Step 1 of 2 · about 3 minutes"), h("h3", {}, "A quick reading check"),
      h("p", {}, "A few short questions so your stories match your reading. This is not graded."));
    const intro = h("div", { class: "lv-intro" }, h("h2", {}, "Before you start"), h("p", { class: "muted" }, "Two short checks find your starting level."));
    append(root, english(swap,home),
      intro,
      step,
      await renderPlacement(home, (n) => n === 3 ? (step.remove(), intro.remove())
        : n === 2 && step.replaceChildren(
        h("div", { class: "upnext-tag" }, "Step 2 of 2 · about 5 minutes"), h("h3", {}, "Your grammar starting point"),
        h("p", {}, "Rounds of 4 questions. Each round adjusts to your answers."))));
    return root;
  }
  const map = d.map;
  const fh = grammar?.data;
  const play = (id) => swap(playQuest(id, home));
  const gctx = { swap, home, levelName: d.levelName, offline: grammar?.offline, noNext: true };
  const earned = earnedMedals(d, fh);
  const fresh = newMedals(d.me, earned);
  const prog = levelProgress(d, fh);

  const levelCard = h("div", { class: "lv-main" },
    h("div", { class: "lv-label" }, "Your level"),
    h("div", { class: "lv-main-name" }, d.main.name),
    h("div", { class: "lv-main-title" }, d.main.title),
    h("div", { class: "bar", title: `${prog.pct}%` }, h("div", { class: "fill", style: `width:${prog.pct}%` })),
    h("p", { class: "small muted lv-main-next" }, prog.text));

  const open = (title, build) => swap(Promise.resolve(build()).then((kids) => subScreen(title, home, ...kids)));
  const sDone = map.quests.filter((q) => q.passed).length;
  const more = h("div", { class: "more-list" },
    grammar ? moreRow("Grammar", fh?.placed && fh.topics.length ? grammarNote(fh.topics) : null, () => open("Grammar", () => [grammarCard(fh, { ...gctx, noNext: false })])) : null,
    moreRow("Stories", `${sDone} of ${map.quests.length} passed`, () => open("Stories", () => storiesScreen(d, play))),
    d.dueWords ? moreRow("Word review", `${d.dueWords} due`, () => swap(renderReview(home))) : null,
    moreRow("Grammar Rush", "10 timed sentences", () => open("Grammar Rush", async () => [await rushCard(swap, home)])),
    moreRow("My progress", [earned.length ? `${earned.length} medal${earned.length === 1 ? "" : "s"}` : "No medals yet", d.streak > 1 ? `${d.streak} days in a row` : null].filter(Boolean).join(" · "), () => open("My progress", () => progressScreen(d, earned))));

  append(root, english(swap,home), levelCard, fresh.length ? quietMedal(fresh) : null, nextCard(nextStep(d, grammar, play, swap, home, gctx)), more);
  return root;
}

function storiesScreen(d, play) {
  const map = d.map;
  const nextId = map.nextUp?.questId;
  const questRow = (q) => h("button", { class: `more-row story-row ${q.passed ? "done" : ""}`, onclick: () => play(q.id) },
    h("span", { class: "more-label" }, q.title,
      h("span", { class: "muted small story-sub" }, q.skill ? d.skills[q.skill]?.label ?? q.skill : "Mixed skills", q.passed ? " · passed" : q.tries ? ` · best ${q.best}/${q.total}` : "")),
    q.stars ? starsEl(q.stars) : null, h("span", { class: "more-go", "aria-hidden": "true" }, "›"));
  const nextQ = map.quests.find((q) => q.id === nextId);
  const nextCardEl = nextQ && h("div", { class: "upnext" }, h("div", { class: "upnext-tag" }, `Next story · ${d.skills[nextQ.skill]?.label ?? ""}`), h("h3", {}, nextQ.title),
    h("button", { class: "primary go", onclick: () => play(nextQ.id) }, "Read the story"));
  const c = map.challenge;
  const challengeCard = c && h("div", { class: `card challenge ${c.passed ? "done" : c.unlocked ? "open" : "locked"}` },
    h("div", { class: "row" }, h("span", { class: "quest-title" }, "Reading Challenge"), h("span", { class: "muted small right" }, c.passed ? "passed" : c.unlocked ? "open" : "locked")),
    h("div", { class: "muted small" }, c.passed ? `Passed · best ${c.best}/${c.total}` : c.unlocked ? "Open. Score 80% to pass." : "Master every reading skill to open it."),
    c.unlocked && h("button", { class: "primary", style: "margin-top:10px", onclick: () => play(c.id) }, c.passed ? "Try again" : "Start the Challenge"));
  return [
    nextCardEl,
    map.maxLevel && c?.passed ? h("div", { class: "notice" }, "You have reached the top level. You can read stories again for practice.") : null,
    h("div", { class: "more-list" }, ...map.quests.map(questRow)),
    h("div", { style: "margin-top:12px" }, challengeCard),
    h("details", { class: "card fold" }, h("summary", {}, "Reading skills"), skillsCard(map, d.skills))];
}

function progressScreen(d, earned) {
  const goalPct = Math.min(100, Math.round((100 * d.todayXp) / d.dailyGoal));
  const ladder = h("ol", { class: "lv-ladder" }, ...LEVEL_TITLES.map((t, i) => {
    const n = i + 1, st = n < d.main.number ? "done" : n === d.main.number ? "current" : "later";
    return h("li", { class: st }, h("span", { class: "lv-ladder-n" }, `Level ${n}`), h("span", {}, t), st === "current" ? h("span", { class: "small muted" }, "you are here") : null);
  }));
  const board = d.leaderboard.length > 0 && h("div", { class: "card" },
    h("h3", {}, "This week in your section"),
    h("table", { class: "board" }, h("tbody", {}, ...d.leaderboard.map((r) => h("tr", { class: r.me ? "me" : "" },
      h("td", { class: "rank" }, `${r.rank}`), h("td", {}, r.name, r.me ? " (you)" : ""), h("td", { class: "right-al" }, `${r.xp} XP`))))),
    d.myRank && d.myRank > 10 && h("p", { class: "muted small" }, `You are #${d.myRank} of ${d.boardSize}.`));
  return [
    h("div", { class: "card" }, h("h3", {}, "Levels"), ladder),
    h("div", { class: "card" }, h("h3", {}, "Today"),
      h("div", { class: "bar" }, h("div", { class: "fill", style: `width:${goalPct}%` })),
      h("p", { class: "small", style: "margin:6px 0 0" }, goalPct >= 100 ? `Goal done: ${d.todayXp} XP today.` : `${d.todayXp} of ${d.dailyGoal} XP today.`),
      h("p", { class: "small muted", style: "margin:2px 0 0" }, `${d.xp} XP in all · ${d.streak} ${d.streak === 1 ? "day" : "days"} in a row · ${d.wordCount} words learned`)),
    h("div", { class: "card" }, h("h3", {}, "Medals"), medalList(earned)),
    board];
}
