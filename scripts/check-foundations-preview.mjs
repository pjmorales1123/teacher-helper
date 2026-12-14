import assert from "node:assert/strict";
import { preview } from "../src/web/js/student/foundations/preview.js";

// Small DOM adapter for a network-free walkthrough. Run with node scripts/check-foundations-preview.mjs.
globalThis.Node = class {
  constructor(tag) { this.tag = tag; this.children = []; }
  append(node) { this.children.push(node); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(key,value) { this[key] = value; }
  addEventListener(key,handler) { this[key] = handler; }
  focus() {}
  get textContent() { return this.children.map(c=>c.textContent ?? c).join(""); }
  set textContent(s) { this.children = [s]; }
  all() { return [this,...this.children.flatMap(c=>c instanceof Node ? c.all() : [])]; }
};
globalThis.document = {createElement: tag=>new Node(tag),createTextNode: s=>s};
const root = preview();
const find = tag => root.all().find(el=>el.tag===tag);
function hit(...labels) {
  for (const label of labels) {
    const button = root.all().find(el=>el.tag==="button" && el.textContent===label);
    assert.ok(button && !button.disabled,label);
    button.click({currentTarget:button});
  }
}
hit("Next word","Next word","Try it","🎒 A bag","📗 A notebook","hands");
hit("opens","Check","Undo","Ben","opens","the","notebook","Check");
find("textarea").value = " ";
hit("Read a short story");
assert.match(root.textContent,/Write your idea first/);
find("textarea").value = "<b>She carries a bag.</b>";
find("input").checked = true;
hit("Read a short story","The class","The bag","A notebook");
assert.match(root.textContent,/Object: after a hint/);
assert.match(root.textContent,/Sentence order: after a hint/);
assert.match(root.textContent,/Help reported/);
assert.match(root.textContent,/Pronoun: after a hint · Detail: first try/);
assert.equal(find("blockquote").textContent,"<b>She carries a bag.</b>");
hit("Try again");
assert.match(root.textContent,/1 of 7/);
assert.doesNotMatch(root.textContent,/carries a bag/);

import { pilot } from "../src/web/js/student/foundations/pilot.js";
import { lessons } from "../src/web/js/student/foundations/pilot-lessons.js";
const panel = pilot();
function press(label) {
  const target = panel.all().find(el=>el.tag==="button" && el.textContent===label);
  assert.ok(target,label);
  target.click();
}
for (const [name,,...tasks] of lessons) {
  press(name);
  for (const [i,[,,choices,key,hint]] of tasks.entries()) {
    if (choices) {
      if (i===0) {
        press(choices[(key+1)%choices.length]);
        assert.ok(panel.textContent.includes(hint));
      }
      press(choices[key]);
    } else {
      panel.all().find(el=>el.tag==="textarea").value = "";
      press("Review writing");
      assert.match(panel.textContent,/Write your sentences first/);
      panel.all().find(el=>el.tag==="textarea").value = "I ran. I fell.";
      press("Review writing");
      press("Independent");
    }
    if (i<2) press("Next task");
  }
  press("Lesson list");
  if (name.startsWith("R1")) assert.match(panel.textContent,/W1 · Write for a reader0\/3/);
}
assert.match(panel.textContent,/R1 · Stories and notices2\/3/);
assert.match(panel.textContent,/W1 · Write for a reader3\/3/);
press("Clear practice results");
assert.doesNotMatch(panel.textContent,/3 tried/);
