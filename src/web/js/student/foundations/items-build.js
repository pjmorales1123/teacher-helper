// Item views that build an answer in steps: order (word chips), sort (a group per card), why (answer, then reason).
import { h } from "../../ui.js";
import { okText, promptEl, shuffle, tx } from "./bits.js";

/** Chips start in a word bank; tap one to move it to the answer row, tap it there to send it back. */
export function orderView(item, ready) {
  const words = item.words ?? [];
  let start = shuffle(words.map((w, i) => ({ i, w })));
  for (let k = 0; k < 4 && words.length > 1 && start.every((c, j) => c.w === words[j]); k++) start = shuffle(start);
  let bank = start, line = [], locked = false;
  const answerRow = h("div", { class: "lf-line" });
  const bankRow = h("div", { class: "lf-bank" });
  const chip = (c, from) => h("button", { type: "button", class: "lf-chip", disabled: locked, onclick: () => move(c, from) }, c.w);
  function move(c, from) {
    if (locked) return;
    if (from === "bank") { bank = bank.filter((x) => x !== c); line = [...line, c]; }
    else { line = line.filter((x) => x !== c); bank = [...bank, c]; }
    draw();
    ready(bank.length ? null : line.map((x) => x.w));
  }
  function draw() {
    answerRow.replaceChildren(...(line.length ? line.map((c) => chip(c, "line")) : [h("span", { class: "muted small" }, "Tap the words below in order.")]));
    bankRow.replaceChildren(...bank.map((c) => chip(c, "bank")));
  }
  draw();
  const el = h("div", { class: "lf-item" }, promptEl(item), answerRow, bankRow);
  return {
    el,
    lock: () => { locked = true; draw(); },
    mark: (_given, correct) => answerRow.classList.add(correct ? "correct" : "wrong"),
  };
}

/** Every card gets one button per group; the response is the chosen group index for each card, in card order. */
export function sortView(item, ready) {
  const groups = item.groups ?? [];
  const picks = (item.cards ?? []).map(() => null);
  let locked = false;
  const rows = (item.cards ?? []).map((c, ci) => {
    const btns = groups.map((g, gi) => h("button", { type: "button", class: "lf-group", onclick: () => {
      if (locked) return;
      picks[ci] = gi;
      btns.forEach((b, k) => b.classList.toggle("picked", k === gi));
      ready(picks.every((p) => p !== null) ? [...picks] : null, "pick");
    } }, g));
    return { el: h("div", { class: "lf-sort-row" }, h("span", { class: "lf-card-text" }, tx(c)), h("span", { class: "lf-groups" }, ...btns)), btns };
  });
  const el = h("div", { class: "lf-item" }, promptEl(item), h("p", { class: "muted small" }, "Choose a group for every card."), ...rows.map((r) => r.el));
  return {
    el,
    lock: () => { locked = true; rows.forEach((r) => r.btns.forEach((b) => (b.disabled = true))); },
    mark: () => rows.forEach((r, ci) => {
      const g = item.cards[ci]?.g;
      if (g === undefined) return;
      r.el.classList.add(picks[ci] === g ? "correct" : "wrong");
      r.btns[g]?.classList.add("correct");
    }),
  };
}

/** Two steps: pick the answer, then the reason that explains it. */
export function whyView(item, ready) {
  let a = null, b = null, locked = false;
  const choiceBtns = shuffle(item.choices ?? []).map((c) => h("button", { type: "button", class: "lf-choice", "data-t": tx(c), onclick: (e) => {
    if (locked) return;
    a = tx(c); b = null;
    choiceBtns.forEach((x) => x.classList.toggle("picked", x === e.currentTarget));
    reasonBtns.forEach((x) => x.classList.remove("picked"));
    step2.hidden = false;
    ready(null);
  } }, tx(c)));
  const reasonBtns = shuffle(item.reasons ?? []).map((c) => h("button", { type: "button", class: "lf-choice", "data-t": tx(c), onclick: (e) => {
    if (locked || a === null) return;
    b = tx(c);
    reasonBtns.forEach((x) => x.classList.toggle("picked", x === e.currentTarget));
    ready({ a, b }, "tap");
  } }, tx(c)));
  const step2 = h("div", { hidden: true }, h("p", { class: "lf-step" }, "Step 2: Why? Pick the reason."), h("div", { class: "lf-choices" }, ...reasonBtns));
  const el = h("div", { class: "lf-item" }, promptEl(item),
    h("p", { class: "lf-step" }, "Step 1: Pick the answer."), h("div", { class: "lf-choices" }, ...choiceBtns), step2);
  const markList = (btns, list, given) => btns.forEach((x) => {
    if (x.dataset.t === okText(list)) x.classList.add("correct");
    else if (x.dataset.t === given) x.classList.add("wrong");
  });
  return {
    el,
    lock: () => { locked = true; [...choiceBtns, ...reasonBtns].forEach((x) => (x.disabled = true)); },
    mark: () => { markList(choiceBtns, item.choices, a); markList(reasonBtns, item.reasons, b); },
  };
}
