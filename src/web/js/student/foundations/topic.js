// One grammar topic: hook story -> Learn it -> drills 1-3 -> back to the story. Works offline from the cached pack.
import { h, loadingEl, withWaiting } from "../../ui.js";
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
    h("div", { class: "toolbar" }, h("button", { onclick: goHome }, "← Back"), h("h2", {}, t.title)),
    offline ? offlineBanner() : null, body);
  const show = (...nodes) => { body.replaceChildren(...nodes.filter(Boolean)); root.scrollIntoView?.({ block: "start" }); };
  const sayOf = (item) => (code) => sayFor(t.mistakes, item ?? { topic: id }, code);
  const homeBtn = (label = "Back to LEVELS") => h("button", { onclick: goHome }, label);
  const btn = (label, fn, primary = true) => h("button", { class: primary ? "primary" : "", onclick: fn }, label);
  const play = (items, heading, onDone, steps = true, lastLabel) => show(steps ? levelSteps(row.state === "story" ? 4 : row.gateLevel) : null, runItems(items, { practice: true, mistakes: t.mistakes, heading, lastLabel, onDone }));

  /** Sends one event (or queues it offline) and moves the local row on. */
  async function record(kind, out, level) {
    const total = out.answers.length;
    const local = kind === "gate" ? out.correct >= GATE_PASS : out.correct >= total - 1 && out.correct >= 1;
    const server = await withWaiting(sendEvent({ eid: newEid(), kind, topic: id, ...(kind === "gate" ? { level } : {}), answers: out.answers }), () => show(loadingEl("Saving your answers…")));
    const passed = server ? server.passed : local;
    if (kind === "gate" || kind === "story") { row = nextRow(row, kind, level, passed); keepRow(id, row); }
    return { passed, codes: out.graded.filter((g) => !g.correct).map((g) => g.code).filter(Boolean) };
  }

  function hook() {
    show(storyCard(t), h("div", { class: "card" }, h("p", {}, "Read the story first. Then answer two quick questions about it."),
      btn("I have read it", () => play(pack.read, "About the story", async (out) => { if (out.answers.length) await record("read", out); learn(); }, false, "On to the rule"))));
  }

  function learn() {
    show(lessonCard(t), h("div", { class: "card" }, h("p", {}, "Read the rule and the examples. Then check yourself."),
      btn(pack.check?.length ? "Check myself" : `Start drill ${row.gateLevel}`, () => (pack.check?.length
        ? play(pack.check, "Check yourself", async (out) => { await record("check", out); gates(row.gateLevel, 0, row.gateMisses); }, false, "Start the drills")
        : gates(row.gateLevel, 0, row.gateMisses)))));
  }

  function gates(level, setNo, misses) {
    const sets = pack.gates?.[level] ?? [];
    const items = setNo < sets.length ? sets[setNo] : shuffle(sets[0] ?? []);
    if (!items.length) return show(h("div", { class: "card" }, h("p", {}, "No drills here yet."), homeBtn()));
    play(items, `Drill ${level}: get 4 of 5 right`, async (out) => {
      const before = row.state;
      const r = await record("gate", out, level);
      if (r.passed) return afterPass(level, before);
      const missed = misses + 1;
      const again = () => (missed % 2 === 0
        ? show(h("div", { class: "card notice" }, "Read the rule once more before the next five."), lessonCard(t),
          h("div", { class: "card" }, btn("Try 5 new items", () => gates(level, setNo + 1, missed))))
        : gates(level, setNo + 1, missed));
      show(almostCard(r.codes, sayOf(), `You got ${out.correct} of ${out.answers.length}. You need 4 of 5. Here is what to watch for:`, "Try 5 new items", again));
    });
  }

  function afterPass(level, before) {
    if (row.state === "mastered" && before === "shaky") return show(winCard("Review passed", `${t.title} is back on track. It will come back in a later review.`, [btn("Back to LEVELS", goHome)]));
    if (row.state === "mastered" && before !== "mastered") return show(winCard("Topic mastered", `${t.title} is done. It will come back from time to time in short reviews.`, [btn("Back to LEVELS", goHome)], { tier: "silver", glyph: "book" }));
    if (row.state === "story") return show(winCard("Drill 3 passed", "Next, go back to the story and use the rule there.", [btn("Back to the story", story)], { tier: "bronze", glyph: "check" }));
    if (row.gateLevel === level + 1) return show(winCard(`Drill ${level} passed`, `Next is drill ${level + 1}. The questions are a little harder.`, [btn(`Start drill ${level + 1}`, () => gates(level + 1, 0, 0))], { tier: "bronze", glyph: "check" }));
    show(winCard("Practice done", `Drill ${level} done. You had already passed it, so your place stays the same.`, [homeBtn()]));
  }

  function story() {
    show(levelSteps(4), h("div", { class: "card" }, h("h3", {}, "Last step: back to the story"),
      h("p", {}, "These questions use the rule inside the story. You can miss one."),
      btn("Start", () => play(shuffle(pack.story), "Back to the story", async (out) => {
        const r = await record("story", out);
        if (r.passed) return show(levelSteps(5), winCard("Topic learned", `You finished every step of ${t.title}. It will come back in mixed practice. Get it right there 2 more times to master it.`, [btn("Back to LEVELS", goHome)]));
        show(almostCard(r.codes, sayOf(), `You got ${out.correct} of ${out.answers.length}. Read the story again and try once more.`, "Try again", story));
      }))), storyCard(t, true));
  }

  function start() {
    if (row.state === "story") return story();
    if (row.state === "new") return hook();
    if (["practice", "mastered"].includes(row.state)) {
      return show(h("div", { class: "card" }, h("h3", {}, row.state === "mastered" ? "Mastered" : "In practice"),
        h("p", {}, row.state === "mastered" ? "You have mastered this topic. Short reviews will bring it back from time to time." : "Pass this topic in Mixed practice to master it."),
        h("div", { class: "row" }, btn("Practise drill 3", () => gates(3, 0, 0), false), homeBtn())), lessonCard(t, false), storyCard(t, true));
    }
    const intro = row.state === "shaky" || mode === "keep-sharp" ? ["Needs review", "You missed this topic in a review. Pass one drill-2 set (4 of 5) to put it back on track."]
      : row.mission || mode === "mission" ? ["Catch-up topic", "This topic is from an earlier level. Read the rule, then pass the drills."]
        : ["Continue", `You are on drill ${row.gateLevel} of 3.`];
    show(h("div", { class: "card lf-intro" }, h("h3", {}, intro[0]), h("p", {}, intro[1]), btn(`Start drill ${row.gateLevel}`, () => gates(row.gateLevel, 0, row.gateMisses))),
      lessonCard(t, row.state === "shaky" || row.mission), storyCard(t, true));
  }

  start();
  return root;
}
