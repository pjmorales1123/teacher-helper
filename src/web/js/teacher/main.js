// Teacher dashboard shell: tab routing and shared state.
import { get, logout, requireRole } from "../api.js";
import { clear, h } from "../ui.js";
import { currentSection, setSection } from "../section.js";
import { renderActivities } from "./activities.js";
import { renderClaims } from "./claims.js";
import { renderGrades } from "./grades.js";
import { renderGrading } from "./grading.js";
import { renderOverview } from "./overview.js";
import { renderStudents } from "./students.js";
import { renderLevelsTeacher } from "./levels/index.js";
import { logoEl } from "../levels-art/index.js";

const views = {
  overview: renderOverview,
  grading: renderGrading,
  activities: renderActivities,
  claims: renderClaims,
  grades: renderGrades,
  students: renderStudents,
  levels: renderLevelsTeacher,
};

const view = document.getElementById("view");
const tabs = document.getElementById("tabs");

async function show(name) {
  for (const b of tabs.querySelectorAll("button")) b.classList.toggle("active", b.dataset.tab === name);
  clear(view).append(h("div", { class: "loading" }, "Loading…"));
  try {
    const content = await views[name]();
    content.classList.add("view-in");
    clear(view).append(content);
  } catch (err) {
    clear(view).append(h("p", { class: "muted" }, err.message));
  }
  active = name;
  history.replaceState(null, "", `#${name}`);
}

tabs.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (b) show(b.dataset.tab);
});
document.getElementById("logout").addEventListener("click", logout);

let active = "overview";
const picker = document.getElementById("section-pick");
export async function refreshSections() {
  const sections = await get("/api/students/sections").catch(() => []);
  const current = currentSection();
  picker.replaceChildren(h("option", { value: "" }, "All sections"),
    ...sections.map((s) => h("option", { value: s, selected: s === current }, s)));
  if (current && !sections.includes(current)) setSection("");
}
picker.addEventListener("change", () => { setSection(picker.value); show(active); });

document.getElementById("logo").replaceWith(logoEl(36));
await requireRole("teacher");
// These two do not depend on each other, so ask for both at once (each request can take a moment on a hosted demo).
const [health] = await Promise.all([get("/api/health").catch(() => ({})), refreshSections()]);
document.getElementById("ai-backend").textContent = health.demo ? "Demo class" : `AI: ${health.aiBackend ?? "?"} CLI`;
if (health.passwordIsDefault) {
  document.getElementById("notice").append(
    h("div", { class: "notice" }, "TEACHER_PASSWORD is not set in .env. Set one before students connect."),
  );
}
show(views[location.hash.slice(1)] ? location.hash.slice(1) : "overview");
// A link or the browser's Back button can change the hash without a reload.
window.addEventListener("hashchange", () => {
  const name = location.hash.slice(1);
  if (views[name] && name !== active) show(name);
});
