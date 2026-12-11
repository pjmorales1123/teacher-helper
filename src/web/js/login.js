import { get, post } from "./api.js";

const msg = document.getElementById("msg");

get("/api/auth/session").then((s) => {
  if (s.role === "teacher") location.replace("/teacher");
  if (s.role === "student") location.replace("/student");
}).catch(() => {});

async function submit(form, path, next) {
  msg.textContent = "";
  const data = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    await post(path, data);
    location.assign(next);
  } catch (err) {
    msg.textContent = err.message;
    msg.style.color = "var(--bad)";
  } finally {
    button.disabled = false;
  }
}

document.getElementById("student-form").addEventListener("submit", (e) => {
  e.preventDefault();
  submit(e.target, "/api/auth/student", "/student");
});
document.getElementById("teacher-form").addEventListener("submit", (e) => {
  e.preventDefault();
  submit(e.target, "/api/auth/teacher", "/teacher");
});

/** Demo mode: show the teacher password and one-tap demo student logins. */
get("/api/auth/demo").then((d) => {
  if (!d.demo) return;
  const box = document.getElementById("demo");
  const pass = d.teacherPassword ? `teacher password is <b>${d.teacherPassword}</b>; ` : "";
  box.innerHTML = `<p><b>Demo:</b> ${pass}students: pick any demo student.</p><div class="row"></div>`;
  const row = box.querySelector(".row");
  for (const s of d.students) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = `${s.name} (ID ${s.id}, PIN ${s.pin})`;
    b.addEventListener("click", () => {
      document.getElementById("sid").value = s.id;
      document.getElementById("spin").value = s.pin;
    });
    row.append(b);
  }
  box.hidden = false;
}).catch(() => {});
