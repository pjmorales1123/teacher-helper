// LEVELS home: level path, grammar path, quest map, challenge, word review, badges.
import { get } from "../../api.js";
import { append, h } from "../../ui.js";
import { logoEl, rankEl, strandEl } from "../../levels-art/index.js";
import { badgeGrid, rankPath, skillsCard } from "./cards.js";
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
  const swap = (p) => Promise.resolve(p).then((n) => root.replaceChildren(n)).catch((e) => root.replaceChildren(h("p", { class: "muted" }, e.message)));
  const home = () => swap(renderHome(swap, home));
  await home();
  return root;
}

const SEGMENTS = [["grammar", "📘 Grammar"], ["stories", "📖 Stories"], ["rush", "⚡ Rush"], ["trophies", "🏅 Trophies"]];
const SEG_KEY = "lv-seg";

/** The one thing to do next: grammar first when it is waiting, else the next story. */
function nextSteps(d, g, play, swap, home, gctx) {
  const steps = [];
  const fh = g?.data;
  if (fh && !fh.placed) steps.push({ ico: "🧭", tag: "START HERE", title: "Find your grammar starting point", text: "About 5 minutes. Your grammar lessons then start at the right place for you.", go: "Start", run: () => openStep("placement", null, fh, gctx) });
  else if (fh?.next && fh.next.kind !== "done") steps.push({ ico: fh.next.kind === "review" ? "🔁" : fh.next.kind === "checkpoint" || fh.next.kind === "challenge" ? "⚔️" : "📘", tag: "GRAMMAR", title: fh.next.label.replace(/\b1 items\b/, "1 item"), text: `${fh.stageName} stage`, go: "Let's go", run: () => openStep(fh.next.kind, fh.next.topic, fh, gctx) });
  const n = d.map.nextUp;
  if (n) steps.push({ ico: n.skill === null ? "⚔️" : "📖", tag: n.skill === null ? "RANK-UP CHALLENGE" : "STORY", title: n.title, text: n.reason, go: n.skill === null ? "Take the Challenge" : "Read and play", run: () => play(n.questId) });
  if (d.dueWords) steps.push({ ico: "🔤", tag: "WORDS", title: `Word review: ${d.dueWords} due`, text: "Quick and keeps your streak going.", go: "Review words", run: () => swap(renderReview(home)) });
  return steps;
}

function upNextCard(steps) {
  const [first, second] = steps;
  if (!first) return h("div", { class: "upnext" }, h("div", { class: "upnext-tag" }, "ALL DONE FOR NOW"), h("h3", {}, "Nice work today 🎉"), h("p", {}, "Come back tomorrow for fresh stories and reviews, or play Grammar Rush below."));
  return h("div", { class: "upnext" },
    h("div", { class: "upnext-row" }, h("span", { class: "upnext-ico", "aria-hidden": "true" }, first.ico),
      h("div", {}, h("div", { class: "upnext-tag" }, "UP NEXT · ", first.tag), h("h3", {}, first.title))),
    first.text ? h("p", {}, first.text) : null,
    h("button", { class: "primary go", onclick: first.run }, first.go),
    second ? h("button", { class: "small-link", onclick: second.run }, `or ${second.tag === "STORY" ? "read" : "do"}: ${second.title}`) : null);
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
    const step = h("div", { class: "upnext" }, h("div", { class: "upnext-tag" }, "STEP 1 OF 2 · ABOUT 3 MINUTES"), h("h3", {}, "A quick reading check"),
      h("p", {}, "A few short questions so your stories match you. There is no score to worry about."));
    append(root,
      h("div", { class: "lv-top" }, h("span", { class: "lv-rank" }, logoEl(56)),
        h("div", { class: "lv-who" }, h("div", { class: "lv-rankname" }, "Welcome to LEVELS"), h("div", { class: "lv-xp" }, "Read stories, master grammar, earn XP and rank up."))),
      step,
      await renderPlacement(home, (n) => n === 3 ? step.replaceChildren(
        h("div", { class: "upnext-tag" }, "ALL SET"), h("h3", {}, "You're placed! 🎉"), h("p", {}, "Here is where you start. Your lessons and stories now match you."))
        : n === 2 && step.replaceChildren(
        h("div", { class: "upnext-tag" }, "STEP 2 OF 2 · ABOUT 5 MINUTES"), h("h3", {}, "Your grammar starting point"),
        h("p", {}, "Rounds of 4 quick questions. Do your best: the next round gets harder when you do well."))));
    return root;
  }
  const map = d.map;
  const play = (id) => swap(playQuest(id, home));
  const gctx = { swap, home, levelName: d.levelName, offline: grammar?.offline, noNext: true };
  const goalPct = Math.min(100, Math.round((100 * d.todayXp) / d.dailyGoal));

  const top = h("div", { class: "lv-top" },
    h("span", { class: "lv-rank" }, rankEl(d.level, 72)),
    h("div", { class: "lv-who" },
      h("div", { class: "lv-rankname" }, d.levelName),
      h("div", { class: "lv-xp" }, `${d.xp} XP`),
      h("div", { class: "bar", title: "Daily goal" }, h("div", { class: "fill", style: `width:${goalPct}%` })),
      h("div", { class: "lv-goal" }, goalPct >= 100 ? `Daily goal done ✓ (${d.todayXp} XP today)` : `Daily goal: ${d.todayXp} / ${d.dailyGoal} XP`),
      h("div", { class: "lv-stats" },
        h("span", { class: `lv-stat ${d.streakAtRisk ? "risk" : ""}` }, `🔥 ${d.streak}-day streak${d.streakAtRisk ? ", play today to keep it" : ""}`),
        h("span", { class: "lv-stat" }, `🔤 ${d.wordCount} words`))));

  const questCard = (q) => h("div", { class: `card quest ${q.passed ? "done" : ""}` },
    h("div", { class: "row" }, h("span", { class: "quest-title" }, q.title), h("span", { class: "right" }, starsEl(q.stars))),
    h("div", { class: "muted small row" }, q.skill ? strandEl(d.skills[q.skill]?.strand, 15) : null, q.skill ? d.skills[q.skill]?.label ?? q.skill : "Mixed skills",
      q.tries ? ` · best ${q.best}/${q.total}` : " · new"),
    h("button", { class: q.passed ? "" : "primary", style: "margin-top:10px", onclick: () => play(q.id) }, q.passed ? "Play again" : "Play"));
  const c = map.challenge;
  const challengeCard = c && h("div", { class: `card challenge ${c.passed ? "done" : c.unlocked ? "open" : "locked"}` },
    h("div", { class: "row" }, h("span", { class: "quest-title" }, c.passed ? "✓ " : c.unlocked ? "⚔ " : "🔒 ", c.title)),
    h("div", { class: "muted small" }, c.passed ? `Passed · best ${c.best}/${c.total}` : c.unlocked ? "Unlocked. Score 80% to rank up." : "Master every skill to unlock."),
    c.unlocked && h("button", { class: "primary", style: "margin-top:10px", onclick: () => play(c.id) }, c.passed ? "Replay challenge" : "Take the challenge"));
  const board = d.leaderboard.length > 0 && h("div", { class: "card" },
    h("div", { class: "row" }, h("h3", {}, "This week in your section"), h("span", { class: "muted small right" }, "XP, last 7 days")),
    h("table", { class: "board" }, h("tbody", {}, ...d.leaderboard.map((r) => h("tr", { class: r.me ? "me" : "" },
      h("td", { class: "rank" }, r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : `#${r.rank}`), h("td", {}, r.name, r.me ? " (you)" : ""), h("td", { class: "right-al" }, `${r.xp} XP`))))),
    d.myRank && d.myRank > 10 && h("p", { class: "muted small" }, `You are #${d.myRank} of ${d.boardSize}. Every quest counts toward this week.`));

  const sections = {
    grammar: async () => grammar
      ? [h("p", { class: "lv-section-intro" }, "Short lessons, then drills. Pass 4 of 5 to move on."), grammarCard(grammar.data, gctx)]
      : [h("p", { class: "muted" }, "Grammar lessons are not available on this server yet.")],
    stories: async () => [
      h("p", { class: "lv-section-intro" }, `${map.name} stories. Pass a skill on ${map.skills[0]?.need ?? 3} stories to master it, then take the Challenge to rank up.`),
      skillsCard(map, d.skills),
      map.maxLevel && c?.passed ? h("div", { class: "notice" }, "Legend rank reached. Keep replaying for three stars.") : null,
      h("div", { class: "cards" }, ...map.quests.map(questCard), challengeCard)],
    rush: async () => [h("p", { class: "lv-section-intro" }, "Fast grammar game for extra XP."), await rushCard(swap, home)],
    trophies: async () => [
      h("div", { class: "card" }, h("h3", {}, "Rank path"), rankPath(d.levels, d.level)),
      board,
      h("div", { class: "card" }, h("h3", {}, "Badges"), badgeGrid(d.badges))],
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
  append(root, top, upNextCard(nextSteps(d, grammar, play, swap, home, gctx)), seg, body);
  const saved = sessionStorage.getItem(SEG_KEY);
  await open(sections[saved] ? saved : grammar ? "grammar" : "stories");
  return root;
}
