import { get, post } from "./api.js";
import { h } from "./ui.js";
import { logoEl } from "./levels-art/index.js";

const msg = document.getElementById("msg");
const forms = { student: document.getElementById("student-form"), teacher: document.getElementById("teacher-form") };
const tabs = { student: document.getElementById("as-student"), teacher: document.getElementById("as-teacher") };
document.getElementById("logo").replaceWith(logoEl(64));

// Someone else may still be signed in on a shared device: say so instead of opening their app.
const wanted = new URLSearchParams(location.search).get("wanted");
get("/api/auth/session").then((s) => {
  if (!s.role) return;
  if (wanted && wanted !== s.role) return showSignedIn(s);
  location.replace(s.role === "teacher" ? "/teacher" : "/student");
}).catch(() => {});

function showSignedIn(s) {
  const who = s.role === "teacher" ? "the teacher" : (s.studentId ? `student ${s.studentId}` : "a student");
  const box = h("div", { class: "card notice signed-in-note" },
    h("p", {}, `This device is still signed in as ${who}.`),
    h("div", { class: "row" },
      h("button", { class: "primary", onclick: async () => { await post("/api/auth/logout").catch(() => {}); location.replace("/"); } }, "Sign out"),
      h("button", { onclick: () => location.replace(s.role === "teacher" ? "/teacher" : "/student") }, s.role === "teacher" ? "Open teacher view" : "Go back")));
  document.querySelector(".signin-brand").after(box);
  if (wanted === "teacher") pick("teacher");
}

function pick(role) {
  for (const r of ["student", "teacher"]) {
    forms[r].hidden = r !== role;
    tabs[r].classList.toggle("on", r === role);
    tabs[r].setAttribute("aria-selected", String(r === role));
  }
  msg.textContent = "";
  forms[role].querySelector("input")?.focus();
}
tabs.student.addEventListener("click", () => pick("student"));
tabs.teacher.addEventListener("click", () => pick("teacher"));

/** Signs in and opens the right app; shows the server's message on failure. */
async function signIn(path, data, next, button) {
  msg.textContent = "";
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Signing in…";
  try {
    await post(path, data);
    location.assign(next);
  } catch (err) {
    msg.textContent = err.message;
    button.disabled = false;
    button.textContent = label;
  }
}

forms.student.addEventListener("submit", (e) => {
  e.preventDefault();
  signIn("/api/auth/student", Object.fromEntries(new FormData(forms.student)), "/student", e.submitter ?? forms.student.querySelector("button"));
});
forms.teacher.addEventListener("submit", (e) => {
  e.preventDefault();
  signIn("/api/auth/teacher", Object.fromEntries(new FormData(forms.teacher)), "/teacher", e.submitter ?? forms.teacher.querySelector("button"));
});

const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Demo mode: one tap signs in as a demo student, or as the teacher. */
get("/api/auth/demo").then((d) => {
  if (!d.demo) return;
  const box = document.getElementById("demo");
  box.append(
    h("h2", {}, "Try the demo"),
    h("p", { class: "small muted" }, "Tap a student to jump straight in. Their progress is sample data."),
    h("div", { class: "demo-people" }, ...d.students.map((s) => h("button", {
      type: "button", class: "demo-person", title: `ID ${s.id}, PIN ${s.pin}`,
      onclick: (e) => signIn("/api/auth/student", { id: s.id, pin: s.pin }, "/student", e.currentTarget),
    }, h("span", { class: "avatar" }, initials(s.name)), s.name.split(" ")[0]))),
    d.teacherPassword ? h("button", {
      type: "button", class: "demo-teacher",
      onclick: (e) => signIn("/api/auth/teacher", { password: d.teacherPassword }, "/teacher", e.currentTarget),
    }, "Open the teacher view") : null);
  box.hidden = false;
}).catch(() => {});
