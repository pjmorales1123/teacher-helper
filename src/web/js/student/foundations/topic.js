// One grammar topic: hook story -> Learn it -> drill levels 1-3 -> back to the story. Works offline from the cached pack.
import { h } from "../../ui.js";
import { shuffle } from "./bits.js";
import { sayFor } from "./items.js";
import { almostCard, lessonCard, levelSteps, offlineBanner, storyCard, winCard } from "./lesson.js";
import { runItems } from "./runner.js";
import { fetchCached, keepRow, newEid, nextRow, packKey, sendEvent } from "./store.js";

const GATE_PASS = 4;

/** mode: "keep-sharp" | "mission" | undefined (only changes the wording; the server row decides where to start). */
export async function playTopic(id, goHome, mode) {
  const { data: pack, offline } = await fetchCached(`/topic/${encodeURIComponent(id)}`, packKey(id));
  const t = pack.topic;
  let row = { gateMisses: 0, ...pack.row };
  const body = h("div");
  const root = h("div", {},
    h("div", { class: "toolbar" }, h("button", { onclick: goHome }, "← Back"), h("h2", {}, t.title), h("span", { class: "chip" }, t.stageName)),
    offline ? offlineBanner() : null, body);
  const show = (...nodes) => { body.replaceChildren(...nodes.filter(Boolean)); root.scrollIntoView?.({ block: "start" }); };
  const sayOf = (item) => (code) => sayFor(t.mistakes, item ?? { topic: id }, code);
  const homeBtn = (label = "Back to LEVELS") => h("button", { onclick: goHome }, label);
  const btn = (label, fn, primary = true) => h("button", { class: primary ? "primary" : "", onclick: fn }, label);
  const play = (items, heading, onDone, steps = true) => show(steps ? levelSteps(row.state === "story" ? 4 : row.gateLevel) : null, runItems(items, { practice: true, mistakes: t.mistakes, heading, onDone }));

  /** Sends one event (or queues it offline) and moves the local row on. */
  async function record(kind, out, level) {
    const total = out.answers.length;
    const local = kind === "gate" ? out.correct >= GATE_PASS : out.correct >= total - 1 && out.correct >= 1;
    const server = await sendEvent({ eid: newEid(), kind, topic: id, ...(kind === "gate" ? { level } : {}), answers: out.answers });
    const passed = server ? server.passed : local;
    if (kind === "gate" || kind === "story") { row = nextRow(row, kind, level, passed); keepRow(id, row); }
    return { passed, codes: out.graded.filter((g) => !g.correct).map((g) => g.code).filter(Boolean) };
  }

  function hook() {
    show(storyCard(t), h("div", { class: "card" }, h("p", {}, "Read the story first. Then answer two quick questions about it."),
      btn("I read it — ask me", () => play(pack.read, "About the story", async (out) => { if (out.answers.length) await record("read", out); learn(); }, false))));
  }

  function learn() {
    show(lessonCard(t), h("div", { class: "card" }, h("p", {}, "Read the rule and the examples. Then check yourself."),
      btn(pack.check?.length ? "Check myself" : `Start level ${row.gateLevel}`, () => (pack.check?.length
        ? play(pack.check, "Check yourself", async (out) => { await record("check", out); gates(row.gateLevel, 0, row.gateMisses); }, false)
        : gates(row.gateLevel, 0, row.gateMisses)))));
  }

  function gates(level, setNo, misses) {
    const sets = pack.gates?.[level] ?? [];
    const items = setNo < sets.length ? sets[setNo] : shuffle(sets[0] ?? []);
    if (!items.length) return show(h("div", { class: "card" }, h("p", {}, "No drills here yet."), homeBtn()));
    play(items, `Level ${level} of 3 · get 4 of 5`, async (out) => {
      const before = row.state;
      const r = await record("gate", out, level);
      if (r.passed) return afterPass(level, before);
      const missed = misses + 1;
      const again = () => (missed % 2 === 0
        ? show(h("div", { class: "card notice" }, "Let's look at the rule once more before the next five."), lessonCard(t),
          h("div", { class: "card" }, btn("Try 5 new items", () => gates(level, setNo + 1, missed))))
        : gates(level, setNo + 1, missed));
      show(almostCard(r.codes, sayOf(), `You got ${out.correct} of ${out.answers.length}. You need 4 of 5. Here is what to watch for:`, "Try 5 new items", again));
    });
  }

  function afterPass(level, before) {
    if (row.state === "mastered" && before === "shaky") return show(winCard("Kept sharp! ✓", `${t.title} is strong again. It goes back to spaced review.`, [homeBtn("Back to LEVELS")]));
    if (row.state === "mastered" && before !== "mastered") return show(winCard("Foundation mission complete! ✓", `${t.title} is locked in. It now comes back now and then in quick reviews.`, [homeBtn("Back to LEVELS")], true));
    if (row.state === "story") return show(winCard("Level 3 passed!", "Now go back to the story and use the rule there.", [btn("Back to the story", story)]));
    if (row.gateLevel === level + 1) return show(winCard(`Level ${level} passed!`, `Next: level ${level + 1}. The questions get a little harder.`, [btn(`Start level ${level + 1}`, () => gates(level + 1, 0, 0))]));
    show(winCard("Good practice!", `Level ${level} done. You are already past this level, so your place on the path stays the same.`, [homeBtn()]));
  }

  function story() {
    show(storyCard(t, true), h("div", { class: "card" }, h("h3", {}, "Back to the story"),
      h("p", {}, "These questions use the rule inside the story. Miss at most one."),
      btn("Start", () => play(shuffle(pack.story), "Back to the story", async (out) => {
        const r = await record("story", out);
        if (r.passed) return show(winCard("Topic in practice: 1 of 3 passes", "Great! Two more passes in Mixed practice (no hints) will master it.", [homeBtn()], true));
        show(almostCard(r.codes, sayOf(), `You got ${out.correct} of ${out.answers.length}. Read the story again and try once more.`, "Try again", story));
      }))));
  }

  function start() {
    if (row.state === "story") return story();
    if (row.state === "new") return hook();
    if (["practice", "mastered"].includes(row.state)) {
      return show(h("div", { class: "card" }, h("h3", {}, row.state === "mastered" ? "Mastered ✓" : "In practice"),
        h("p", {}, row.state === "mastered" ? "You already mastered this topic. Quick reviews keep it sharp." : "This topic is earning its passes in Mixed practice."),
        h("div", { class: "row" }, btn("Practise level 3", () => gates(3, 0, 0), false), homeBtn())), lessonCard(t, false), storyCard(t, true));
    }
    const intro = row.state === "shaky" || mode === "keep-sharp" ? ["Keep it sharp", "This one slipped a little in review. Pass one level-2 set (4 of 5) to lock it in again."]
      : row.mission || mode === "mission" ? ["Foundation mission", "A quick tune-up on a skill you need. Read the rule, then pass the drills."]
        : ["Welcome back", `You are on level ${row.gateLevel} of 3.`];
    show(h("div", { class: "card lf-intro" }, h("h3", {}, intro[0]), h("p", {}, intro[1]), btn(`Start level ${row.gateLevel}`, () => gates(row.gateLevel, 0, row.gateMisses))),
      lessonCard(t, row.state === "shaky" || row.mission), storyCard(t, true));
  }

  start();
  return root;
}
