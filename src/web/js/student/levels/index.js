// LEVELS home: level path, grammar path, quest map, challenge, word review, badges.
import { get } from "../../api.js";
import { append, h, loadingEl, withWaiting } from "../../ui.js";
import { strandEl } from "../../levels-art/index.js";
import { rankPath, skillsCard } from "./cards.js";
import { earnedMedals, medalList, medalRow, newMedalCard, newMedals } from "./medals.js";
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

const SEGMENTS = [["grammar", "Grammar"], ["stories", "Stories"], ["rush", "Grammar Rush"], ["trophies", "Progress"]];
const SEG_KEY = "lv-seg";

/** The one thing to do next: grammar first when it is waiting, else the next story. */
function nextSteps(d, g, play, swap, home, gctx) {
  const steps = [];
  const fh = g?.data;
  if (fh && !fh.placed) steps.push({ tag: "Start here", title: "Find your grammar starting point", text: "About 5 minutes. Your grammar lessons then start at the right place for you.", go: "Start", run: () => openStep("placement", null, fh, gctx) });
  else if (fh?.next && fh.next.kind !== "done") steps.push({ tag: "Grammar", title: fh.next.label.replace(/\b1 items\b/, "1 item"), text: `Grammar ${fh.stageName}`, go: "Start", run: () => openStep(fh.next.kind, fh.next.topic, fh, gctx) });
  const n = d.map.nextUp;
  if (n) steps.push({ tag: n.skill === null ? "Challenge" : "Story", title: n.title, text: n.reason, go: n.skill === null ? "Start the Challenge" : "Read the story", run: () => play(n.questId) });
  if (d.dueWords) steps.push({ tag: "Words", title: `Word review: ${d.dueWords} due`, text: "A short review of words from your stories.", go: "Review words", run: () => swap(renderReview(home)) });
  return steps;
}

function upNextCard(steps) {
  const [first, second] = steps;
  if (!first) return h("div", { class: "upnext" }, h("div", { class: "upnext-tag" }, "Nothing due"), h("h3", {}, "You are done for today"), h("p", {}, "New stories and reviews come tomorrow. You can still play Grammar Rush below."));
  return h("div", { class: "upnext" },
    h("div", { class: "upnext-tag" }, "Next: ", first.tag), h("h3", {}, first.title),
    first.text ? h("p", {}, first.text) : null,
    h("button", { class: "primary go", onclick: first.run }, first.go),
    second ? h("button", { class: "small-link", onclick: second.run }, `Or: ${second.title}`) : null);
}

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
    append(root,
      h("div", { class: "lv-intro" }, h("h2", {}, "Before you start"), h("p", { class: "muted" }, "Two short checks find the right level for your stories and your grammar lessons.")),
      step,
      await renderPlacement(home, (n) => n === 3 ? step.replaceChildren(
        h("div", { class: "upnext-tag" }, "Checks done"), h("h3", {}, "Your starting levels are set"), h("p", {}, "Your stories and grammar lessons now start at the right place."))
        : n === 2 && step.replaceChildren(
        h("div", { class: "upnext-tag" }, "Step 2 of 2 · about 5 minutes"), h("h3", {}, "Your grammar starting point"),
        h("p", {}, "Rounds of 4 questions. Each round adjusts to your answers."))));
    return root;
  }
  const map = d.map;
  const play = (id) => swap(playQuest(id, home));
  const gctx = { swap, home, levelName: d.levelName, offline: grammar?.offline, noNext: true };
  const goalPct = Math.min(100, Math.round((100 * d.todayXp) / d.dailyGoal));

  const gStage = grammar?.data?.placed ? grammar.data.stageName : null;
  const earned = earnedMedals(d, grammar?.data);
  const fresh = newMedals(d.me, earned);
  const top = h("div", { class: "lv-top" },
    h("div", { class: "lv-levels" },
      h("div", {}, h("div", { class: "lv-label" }, "Reading"), h("div", { class: "lv-level" }, d.levelName)),
      gStage ? h("div", {}, h("div", { class: "lv-label" }, "Grammar"), h("div", { class: "lv-level" }, gStage)) : null),
    h("div", { class: "lv-who" },
      h("div", { class: "lv-goal" }, goalPct >= 100 ? `Today's goal done: ${d.todayXp} XP` : `Today: ${d.todayXp} of ${d.dailyGoal} XP`),
      h("div", { class: "bar", title: "Today's goal" }, h("div", { class: "fill", style: `width:${goalPct}%` })),
      h("div", { class: "lv-stats muted small" },
        `${d.xp} XP in all · ${d.streak} ${d.streak === 1 ? "day" : "days"} in a row · ${d.wordCount} words`)),
    medalRow(earned, () => { open("trophies"); seg.scrollIntoView({ block: "start", behavior: "smooth" }); }));

  const questCard = (q) => h("div", { class: `card quest ${q.passed ? "done" : ""}` },
    h("div", { class: "row" }, h("span", { class: "quest-title" }, q.title), h("span", { class: "right" }, starsEl(q.stars))),
    h("div", { class: "muted small row" }, q.skill ? strandEl(d.skills[q.skill]?.strand, 15) : null, q.skill ? d.skills[q.skill]?.label ?? q.skill : "Mixed skills",
      q.tries ? ` · best ${q.best}/${q.total}` : " · new"),
    h("button", { class: q.passed ? "" : "primary", style: "margin-top:10px", onclick: () => play(q.id) }, q.passed ? "Play again" : "Play"));
  const c = map.challenge;
  const challengeCard = c && h("div", { class: `card challenge ${c.passed ? "done" : c.unlocked ? "open" : "locked"}` },
    h("div", { class: "row" }, h("span", { class: "quest-title" }, c.title), h("span", { class: "muted small right" }, c.passed ? "passed" : c.unlocked ? "open" : "locked")),
    h("div", { class: "muted small" }, c.passed ? `Passed · best ${c.best}/${c.total}` : c.unlocked ? "Open. Score 80% to move up a level." : "Master every skill to unlock."),
    c.unlocked && h("button", { class: "primary", style: "margin-top:10px", onclick: () => play(c.id) }, c.passed ? "Replay challenge" : "Take the challenge"));
  const board = d.leaderboard.length > 0 && h("div", { class: "card" },
    h("div", { class: "row" }, h("h3", {}, "This week in your section"), h("span", { class: "muted small right" }, "XP, last 7 days")),
    h("table", { class: "board" }, h("tbody", {}, ...d.leaderboard.map((r) => h("tr", { class: r.me ? "me" : "" },
      h("td", { class: "rank" }, `${r.rank}`), h("td", {}, r.name, r.me ? " (you)" : ""), h("td", { class: "right-al" }, `${r.xp} XP`))))),
    d.myRank && d.myRank > 10 && h("p", { class: "muted small" }, `You are #${d.myRank} of ${d.boardSize}. Every story counts toward this week.`));

  const sections = {
    grammar: async () => grammar
      ? [h("p", { class: "lv-section-intro" }, "Short lessons, then drills. Pass 4 of 5 to move on."), grammarCard(grammar.data, gctx)]
      : [h("p", { class: "muted" }, "Grammar lessons are not available on this server yet.")],
    stories: async () => [
      h("p", { class: "lv-section-intro" }, `${map.name} stories. Pass a skill on ${map.skills[0]?.need ?? 3} stories to master it, then take the Challenge to move up a level.`),
      skillsCard(map, d.skills),
      map.maxLevel && c?.passed ? h("div", { class: "notice" }, "You have reached the top level. You can replay stories for practice.") : null,
      h("div", { class: "cards" }, ...map.quests.map(questCard), challengeCard)],
    rush: async () => [h("p", { class: "lv-section-intro" }, "Ten timed sentences. Fill the blank."), await rushCard(swap, home)],
    trophies: async () => [
      h("div", { class: "card" }, h("h3", {}, "Reading levels"), rankPath(d.levels, d.level)),
      board,
      h("div", { class: "card" }, h("h3", {}, "Medals"), medalList(earned))],
  };
  const body = h("div");
  const seg = h("div", { class: "lv-seg", role: "tablist" });
  const open = async (name) => {
    sessionStorage.setItem(SEG_KEY, name);
    for (const b of seg.children) b.classList.toggle("on", b.dataset.seg === name);
    body.replaceChildren(h("div", { class: "loading" }, "Loading…"));
    try {
      body.replaceChildren(h("div", { class: "view-in" }, ...(await sections[name]())));
    } catch (e) {
      body.replaceChildren(h("p", { class: "muted" }, e.message));
    }
  };
  for (const [name, label] of SEGMENTS) seg.append(h("button", { "data-seg": name, role: "tab", onclick: () => open(name) }, label));
  append(root, top, fresh.length ? newMedalCard(fresh) : null, upNextCard(nextSteps(d, grammar, play, swap, home, gctx)), seg, body);
  const saved = sessionStorage.getItem(SEG_KEY);
  await open(sections[saved] ? saved : grammar ? "grammar" : "stories");
  return root;
}
