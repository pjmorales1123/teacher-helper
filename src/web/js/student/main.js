// Student page shell: LEVELS first, then required work, effort claims, grades.
import { get, logout, requireRole } from "../api.js";
import { clear, h } from "../ui.js";
import { renderClaims } from "./claims.js";
import { renderGrades } from "./grades.js";
import { renderWork } from "./work.js";
import { renderLevels } from "./levels/index.js";

const views = { work: renderWork, levels: renderLevels, claims: renderClaims, grades: renderGrades };
const view = document.getElementById("view");
const tabs = document.getElementById("tabs");

let showing = 0;
async function show(name) {
  const n = ++showing;
  for (const b of tabs.querySelectorAll("button")) b.classList.toggle("active", b.dataset.tab === name);
  history.replaceState(null, "", `#${name}`);
  clear(view).append(h("div", { class: "loading" }, "Loading…"));
  let content;
  try {
    content = await views[name]();
  } catch (err) {
    content = h("div", { class: "card" }, h("p", {}, err.message), h("button", { onclick: () => show(name) }, "Try again"));
  }
  if (n !== showing) return; // another tab was opened meanwhile
  content.classList.add("view-in");
  clear(view).append(content);
  window.scrollTo({ top: 0 });
}

tabs.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (b) show(b.dataset.tab);
});
document.getElementById("logout").addEventListener("click", logout);

await requireRole("student");
try {
  const me = await get("/api/student/me");
  document.getElementById("who").textContent = me.name;
  document.getElementById("section").textContent = `${me.section} · ${me.id}`;
  document.getElementById("avatar").textContent = me.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
} catch (err) {
  if (!err.offline) throw err;
  document.getElementById("section").textContent = "Offline";
}
show(views[location.hash.slice(1)] ? location.hash.slice(1) : "levels");
