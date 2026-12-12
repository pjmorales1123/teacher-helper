// Grammar Foundations on the device: cached home and packs, the offline outbox, sync, and optimistic local state.
import { apiFetch, get } from "../../api.js";

const BASE = "/api/student/levels/foundations";
const OUTBOX = "lf_outbox";
const HOME = "lf_home";
export const packKey = (name) => `lf_pack_${name}`;

export function load(key) {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked: keep going without a cache */ }
}
export const drop = (key) => { try { localStorage.removeItem(key); } catch { /* ignore */ } };

/** True when an api.js error means "no connection" rather than a real server answer. */
export const isOffline = (e) => Boolean(e?.offline) || /^Cannot reach/.test(e?.message ?? "") || navigator.onLine === false;

export function newEid() {
  if (globalThis.crypto?.randomUUID) {
    try { return crypto.randomUUID(); } catch { /* not a secure context */ }
  }
  return `e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
}

/** GET with a localStorage fallback. Returns { data, offline }. */
export async function fetchCached(path, key) {
  try {
    const data = await get(`${BASE}${path}`);
    save(key, data);
    return { data, offline: false };
  } catch (e) {
    if (!isOffline(e)) throw e;
    const data = load(key);
    if (!data) throw new Error("You are offline, and this part was not saved on this phone yet. Open it once while connected.");
    return { data, offline: true };
  }
}

/** The grammar home, or null when the grammar strand is not available. */
export async function loadHome() {
  await flush();
  try { return await fetchCached("/home", HOME); } catch { return null; }
}
export const cachedHome = () => load(HOME);

export const outbox = () => load(OUTBOX) ?? [];
let flushing = null;

/** Sends queued events; removes every event the server answered (with or without an error). */
export function flush() {
  if (!flushing) flushing = sendBatch().finally(() => { flushing = null; });
  return flushing;
}

async function sendBatch() {
  const batch = outbox().slice(0, 100);
  if (!batch.length) return null;
  let res;
  try {
    const r = await apiFetch(`${BASE}/sync`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ events: batch }) });
    if (!r.ok) return null;
    res = await r.json();
  } catch {
    return null; // still offline: the events stay in the outbox
  }
  if (!Array.isArray(res?.results)) return null;
  const answered = new Set(res.results.map((x) => x.eid));
  save(OUTBOX, outbox().filter((e) => !answered.has(e.eid)));
  if (res.home) save(HOME, res.home);
  if (answered.size && outbox().length) setTimeout(flush, 0);
  return res;
}

/** Queues one event and tries to send it now. Returns the server result, or null when offline. */
export async function sendEvent(ev) {
  save(OUTBOX, [...outbox(), ev]);
  if (flushing) await flushing;
  const res = await flush();
  const mine = res?.results.find((x) => x.eid === ev.eid);
  return mine && !mine.error ? mine : null;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => flush());
  setTimeout(() => flush(), 0);
}

/** Optimistic row change after a practice event (mirrors rules.ts gateStep / storyStep for the current level). */
export function nextRow(row, kind, level, passed) {
  const r = { ...row };
  if (kind === "gate") {
    if (r.state === "new") r.state = "learning";
    if (level !== r.gateLevel || !["learning", "shaky"].includes(r.state)) return r;
    if (!passed) return { ...r, gateMisses: r.gateMisses + 1 };
    r.gateMisses = 0;
    if (r.state === "shaky" || (level >= 3 && r.mission)) return { ...r, state: "mastered", mission: false };
    if (level >= 3) return { ...r, state: "story", gateLevel: 4 };
    return { ...r, gateLevel: level + 1 };
  }
  if (kind === "story" && passed && r.state === "story") return { ...r, state: "practice", passes: Math.max(r.passes ?? 0, 1) };
  return r;
}

/** Stores a topic's new row in its cached pack and in the cached home, and moves `next` on when it is stale. */
export function keepRow(topicId, row) {
  const pack = load(packKey(topicId));
  if (pack) save(packKey(topicId), { ...pack, row });
  const home = cachedHome();
  if (!home) return;
  const fix = (t) => (t.id === topicId ? { ...t, state: row.state, gateLevel: row.gateLevel, passes: row.passes ?? t.passes, mission: row.mission } : t);
  home.topics = home.topics.map(fix);
  home.missions = home.missions.map(fix).filter((t) => t.state !== "mastered");
  home.shaky = home.shaky.map(fix).filter((t) => t.state === "shaky");
  const stale = home.next?.topic === topicId && !["learning", "story", "shaky", "new"].includes(row.state);
  if (stale) {
    const doing = home.missions[0] ?? home.topics.find((t) => ["learning", "story"].includes(t.state)) ?? home.topics.find((t) => t.state === "new");
    const practising = home.topics.some((t) => t.state === "practice");
    home.next = doing ? { kind: doing.mission ? "mission" : "topic", topic: doing.id, label: doing.mission ? `Foundation mission: ${doing.title}` : doing.title }
      : practising ? { kind: "mixed", label: "Mixed practice" } : { kind: "done", label: "Connect to see what comes next" };
  }
  save(HOME, home);
}
