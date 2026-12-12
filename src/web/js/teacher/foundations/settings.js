// Grammar Foundations settings: the class PIN for Challenges and Checkpoints, and whether rank needs grammar.
import { get, put } from "../../api.js";
import { busy, field, h, toast } from "../../ui.js";

const API = "/api/levels/foundations/settings";

export async function renderSettings(nav) {
  const s = await get(API);
  const pin = h("input", { value: s.pin, inputmode: "numeric", maxlength: "6", placeholder: "No PIN", autocomplete: "off", style: "max-width:12em" });
  const rank = h("input", { type: "checkbox", checked: s.grammarRank });
  const save = h("button", { class: "primary", onclick: () => busy(save, async () => {
    const value = pin.value.trim();
    if (value && !/^\d{4,6}$/.test(value)) throw new Error("Use 4 to 6 digits for the class PIN, or leave it empty.");
    await put(API, { pin: value, grammarRank: rank.checked });
    toast(value ? `Saved. Class PIN is ${value}.` : "Saved. No class PIN.");
    nav.settings();
  }) }, "Save settings");
  const clearPin = h("button", { onclick: () => { pin.value = ""; } }, "Clear PIN");
  return h("div", {},
    h("div", { class: "card" }, h("h3", {}, "Class PIN for Challenges and Checkpoints"),
      h("p", { class: "small" }, s.pin ? `A PIN is set now: ${s.pin}.` : "No PIN is set now."),
      h("p", { class: "small" }, "Without a PIN, a student can take a level Challenge once a day, anywhere (also at home)."),
      h("p", { class: "small" }, "With a PIN set, a student can only start a Challenge or Checkpoint after you announce the PIN in class, ",
        "and they may retake it in class as many times as needed. Use this when you want tests done where you can see them, ",
        "or for a re-sit. Change or clear the PIN after the session so it does not spread."),
      h("div", { class: "row" }, field("PIN (4 to 6 digits, empty = no PIN)", pin), clearPin)),
    h("div", { class: "card" }, h("h3", {}, "Levels and grammar"),
      h("label", { class: "row", style: "font-weight:400" }, rank, " Moving up a level needs both reading and grammar"),
      h("p", { class: "small muted", style: "margin-top:6px" }, "On (recommended): a student moves up a level only after passing both the reading part and the grammar part of that level's Challenge. ",
        "Off: the reading part alone moves the level. Grammar lessons, drills and Challenges still run; they just do not hold the level back."),
      h("p", { class: "small muted" }, "Levels never go down on screen. Gaps become catch-up topics instead.")),
    h("div", { class: "row" }, save));
}
