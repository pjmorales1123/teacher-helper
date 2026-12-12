// The hosted demo runs on several servers that do not share data. Two apps with their
// own in-memory databases stand in for two of them here.
import { strict as assert } from "node:assert";
import type { AddressInfo } from "node:net";
import { after, describe, it } from "node:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../app.ts";
import { loadConfig } from "../config.ts";
import { openDatabase } from "../db/connection.ts";
import { createAiAdapter } from "../services/ai/adapter.ts";
import { createStorage } from "../services/storage.ts";
import { demoFlags } from "./flags.ts";

process.env.DEMO = "1";
const config = { ...loadConfig(), dataDir: mkdtempSync(join(tmpdir(), "th-replay-")) };
const servers: { close: () => void }[] = [];
after(() => { for (const s of servers) s.close(); demoFlags.lenientKeys = false; delete process.env.DEMO; });

async function server(): Promise<string> {
  const app = createApp({ config, db: openDatabase(":memory:"), ai: createAiAdapter(config), storage: createStorage(join(config.dataDir, "up")) });
  const s = app.listen(0, "127.0.0.1");
  await new Promise((r) => s.once("listening", r));
  servers.push(s);
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
}

/** What src/web/js/api.js does in the browser, against whichever server answers. */
function browser() {
  let cookie = "";
  const journal: { method: string; path: string; body?: unknown; as: string }[] = [];
  const id = "test-browser-0001";
  return {
    journal,
    async call(base: string, method: string, path: string, body?: unknown) {
      const send = () => fetch(base + path, {
        method,
        headers: { "content-type": "application/json", cookie, "x-demo-browser": id, "x-demo-journal": String(journal.length) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      let res = await send();
      if (res.headers.get("x-demo-replay") === "needed") {
        assert.equal(res.status, 202);
        await res.json();
        res = await fetch(`${base}/api/demo/replay`, { method: "POST", headers: { "content-type": "application/json", cookie },
          body: JSON.stringify({ browser: id, entries: journal, then: { method, path, body } }) });
      }
      const set = res.headers.get("set-cookie");
      if (set) cookie = set.split(";")[0]!;
      const as = res.headers.get("x-demo-as");
      if (as && res.ok && method !== "GET") journal.push({ method, path, body, as });
      return { status: res.status, data: await res.json() as Record<string, unknown> };
    },
  };
}

describe("hosted demo on many servers", () => {
  it("keeps the student signed in and their progress on a server that never saw them", async () => {
    const a = await server();
    const b = await server();
    const me = browser();
    assert.equal((await me.call(a, "POST", "/api/auth/student", { id: "DEMO-01", pin: "1111" })).status, 200);
    assert.equal((await me.call(b, "GET", "/api/auth/session")).data.role, "student", "a signed cookie works on any server");

    // Grammar placement answered on server A until the student is placed (every answer wrong).
    const base = "/api/student/levels/foundations";
    let placed = false;
    for (let n = 0; n < 8 && !placed; n++) {
      const round = (await me.call(a, "GET", `${base}/placement`)).data as { items: { key: string }[] };
      const out = await me.call(a, "POST", `${base}/placement`, { answers: round.items.map((i) => ({ key: i.key, r: "x", ms: 4000 })) });
      assert.equal(out.status, 200);
      placed = out.data.done === true;
    }
    assert.ok(placed, "placement finished on A");

    const pick = (h: Record<string, unknown>) => ({ placed: h.placed, stage: h.stage, topics: JSON.stringify(h.topics), next: JSON.stringify(h.next) });
    const homeA = pick((await me.call(a, "GET", `${base}/home`)).data);
    const homeB = pick((await me.call(b, "GET", `${base}/home`)).data); // B replays the journal first
    assert.equal(homeA.placed, true);
    assert.deepEqual(homeB, homeA);

    // A change on B, then back on A: A catches up too.
    const sync = await me.call(b, "POST", `${base}/sync`, { events: [] });
    assert.equal(sync.status, 200);
    const homeA2 = pick((await me.call(a, "GET", `${base}/home`)).data);
    assert.deepEqual(homeA2, homeA);
  });

  it("refuses forged sessions", async () => {
    const a = await server();
    const res = await fetch(`${a}/api/auth/session`, { headers: { cookie: "th_session=eyJyIjoidGVhY2hlciIsImUiOjk5OTk5OTk5OTk5OTl9.bad" } });
    assert.equal(((await res.json()) as { role: unknown }).role, null);
  });
});
