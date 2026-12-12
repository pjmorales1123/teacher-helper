// Tiny fetch wrapper. Every call returns parsed JSON or throws Error(message).

// Hosted demo only: the demo runs on several short-lived servers that do not share
// data. This browser keeps a journal of its own changes; when a server says it has
// not seen all of them (x-demo-replay: needed), the journal goes to /api/demo/replay
// together with the request, and that server catches up and answers it. The school
// LAN server never sends x-demo-instance, so none of this runs there.
const DEMO_ON = "demo-on";
const DEMO_JOURNAL = "demo-journal";
const DEMO_BROWSER = "demo-browser";
let demoOn = localStorage.getItem(DEMO_ON) === "1";
const journal = () => { try { return JSON.parse(localStorage.getItem(DEMO_JOURNAL) || "[]"); } catch { return []; } };
function browserId() {
  let id = localStorage.getItem(DEMO_BROWSER);
  if (!id) { id = crypto.randomUUID?.() ?? `b${Date.now()}${Math.random().toString(36).slice(2)}`; localStorage.setItem(DEMO_BROWSER, id); }
  return id;
}
let writes = Promise.resolve(); // changes go one at a time so the journal order matches the server's

/** fetch() for /api paths, with the hosted demo's journal kept in step. */
export function apiFetch(path, init = {}) {
  const method = (init.method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD") return demoSend(path, init, method);
  const run = writes.then(() => demoSend(path, init, method));
  writes = run.catch(() => undefined);
  return run;
}

async function demoSend(path, init, method) {
  const send = () => {
    const headers = { ...(init.headers || {}) };
    if (demoOn) { headers["x-demo-browser"] = browserId(); headers["x-demo-journal"] = String(journal().length); }
    return fetch(path, { ...init, headers });
  };
  let res = await send();
  if (!demoOn && res.headers.get("x-demo-instance")) { demoOn = true; localStorage.setItem(DEMO_ON, "1"); }
  if (demoOn && res.headers.get("x-demo-replay") === "needed") {
    // This server has not seen all our changes. Send them with the request itself, so the server that
    // catches up is the one that answers (the next plain request could reach yet another server).
    await res.json().catch(() => null); // read the unused answer, so the browser can finish the request
    let body;
    try { body = typeof init.body === "string" ? JSON.parse(init.body) : undefined; } catch { body = undefined; }
    res = await fetch("/api/demo/replay", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ browser: browserId(), entries: journal(), then: { method, path, body } }) });
  }
  const as = res.headers.get("x-demo-as");
  if (demoOn && as && res.ok && method !== "GET") {
    const body = typeof init.body === "string" && init.body.length < 100_000 ? JSON.parse(init.body) : undefined;
    const list = journal();
    list.push({ method, path, body, as });
    try { localStorage.setItem(DEMO_JOURNAL, JSON.stringify(list)); } catch { /* storage full: keep going */ }
  }
  return res;
}

export async function api(method, path, body) {
  const init = { method, headers: {} };
  if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await apiFetch(path, init);
  } catch {
    throw new Error("Cannot reach the server. Is it still running?");
  }
  const data = await res.json().catch(() => ({}));
  if (data.offline) {
    // The service worker answers this when the phone cannot reach the laptop.
    const err = new Error("You are offline. This will work again when you reconnect to the class Wi-Fi.");
    err.offline = true;
    throw err;
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const get = (p) => api("GET", p);
export const post = (p, b) => api("POST", p, b ?? {});
export const put = (p, b) => api("PUT", p, b);
export const del = (p) => api("DELETE", p);

/** Redirect to the login page unless the session has the wanted role. */
export async function requireRole(role) {
  let s;
  try {
    s = await get("/api/auth/session");
  } catch (err) {
    if (err.offline) return { role, offline: true }; // keep the cached app usable offline
    throw err;
  }
  if (s.role !== role) {
    location.replace(s.role ? `/?wanted=${role}` : "/");
    return new Promise(() => {}); // stop here quietly while the page changes
  }
  return s;
}

export async function logout() {
  await post("/api/auth/logout");
  location.replace("/");
}
