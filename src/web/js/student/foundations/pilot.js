import { h } from "../../ui.js";
import { lessons } from "./pilot-lessons.js";

const btn = (label, onclick) => h("button", {type:"button", onclick,
  style:"margin:4px;min-height:44px;white-space:normal;text-align:left"}, label);

export function pilot() {
  const root = h("section", {style:"padding:12px;overflow-wrap:anywhere"});
  const results = lessons.map(() => new Map());
  function show(title, ...body) {
    const heading = h("h3", {tabindex:"-1"}, title);
    root.replaceChildren(heading, ...body.flat());
    if (root.isConnected) heading.focus();
  }
  function menu() {
    const items = lessons.map(([name], i) => {
      const scores = [...results[i].values()];
      const independent = scores.filter(x => x === "Independent").length;
      return h("div", {}, btn(name, () => play(i, 0)),
        h("small", {}, independent + "/3 independent · " + scores.length + " tried"));
    });
    show("English Foundations", h("p", {}, "Teacher practice only. Results clear when you leave this view. Try each context without help before moving on."),
      h("h4", {}, "Foundations"), ...items.slice(0,6),
      h("h4", {}, "Reading"), items[6], h("h4", {}, "Writing"), ...items.slice(7),
      btn("Clear practice results", () => { results.forEach(r => r.clear()); menu(); }));
  }
  function play(i, n) {
    const [name, model, ...tasks] = lessons[i];
    const [scene, prompt, choices, key, hint] = tasks[n];
    const status = h("p", {role:"status"});
    const back = btn("Lesson list", menu);
    const count = h("small", {}, "Task " + (n+1) + " of " + tasks.length);
    const context = h("p", {style:"font-size:1.2em"}, scene);
    const question = h("strong", {}, prompt);
    function record(score) {
      if (results[i].has(n) && score === "Independent" && results[i].get(n) !== "Independent") score = "Correct on repeat";
      results[i].set(n, score);
      const next = n+1 < tasks.length ? n+1 : tasks.findIndex((_, j) => ["Needs practice","With help"].includes(results[i].get(j)));
      show(name, count, context, h("p", {}, score),
        next < 0 ? h("p", {}, "Practice complete. Check again later with new material.") :
          btn(n+1 < tasks.length ? "Next task" : "Review with help", () => play(i, next)),
        back);
    }
    const controls = [];
    if (choices) {
      let helped = false;
      choices.forEach((label,j) => controls.push(btn(label, () => {
        if (j === key) record(helped ? "Correct after help" : "Independent");
        else {
          helped = true;
          results[i].set(n, "Needs practice");
          status.textContent = hint;
        }
      })));
    } else {
      const field = h("textarea", {rows:4,maxLength:600,style:"width:100%;box-sizing:border-box"});
      controls.push(h("label", {}, "Your two sentences", field), btn("Review writing", () => {
        const text = field.value.trim();
        if (!text) { status.textContent = "Write your sentences first."; field.focus(); return; }
        show(name, question, h("blockquote", {}, text), h("h4", {}, "Teacher check"),
          h("p", {}, "Are both ideas complete, connected and accurate for this task? Check the target verb when applicable. Discuss spelling separately."),
          ...["Independent","With help","Needs practice"].map(label => btn(label, () => record(label))),
          btn("Revise", render), back);
      }));
    }
    function render() {
      status.textContent = "";
      show(name, count, n===0 ? h("p", {}, model) : h("hr",{}), context, question,
        h("div", {}, ...controls), status, back);
    }
    render();
  }
  menu();
  return root;
}
