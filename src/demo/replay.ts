// Hosted demo only (DEMO=1 on Vercel). The demo runs on several short-lived server
// instances, each with its own throwaway database, so progress saved on one instance
// is missing on the next. The browser keeps a journal of its own changes (every
// successful POST/PUT/DELETE). Each request says how long that journal is; an
// instance that has not seen all of it answers 202 with x-demo-replay: needed. The browser then
// sends the journal and the request it wanted to /api/demo/replay; whichever instance gets that
// replays the missing entries through the app itself and answers the request in the same go,
// so catching up and answering never land on two different instances.
// The LAN server never mounts any of this.
import { randomUUID } from "node:crypto";
import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import type { Express, NextFunction, Request, Response } from "express";
import { sessionToken } from "../services/auth.ts";

const MAX_ENTRIES = 2000;

interface Entry { method: string; path: string; body?: unknown; as?: string }

const journaled = (req: Request): boolean =>
  req.method !== "GET" && req.method !== "HEAD" && !req.path.startsWith("/auth/") && !req.path.startsWith("/demo/");

/** Mounts the journal check on /api and the replay route. Each app is one demo server. */
export function mountDemoReplay(app: Express): void {
  const instance = randomUUID();
  /** How many journal entries this server has applied, per browser. */
  const applied = new Map<string, number>();
  app.use("/api", (req, res, next) => demoSync(req, res, next, instance, applied));
  app.post("/api/demo/replay", replayRoute(app, instance, applied));
}

function demoSync(req: Request, res: Response, next: NextFunction, DEMO_INSTANCE: string, applied: Map<string, number>): void {
  res.setHeader("x-demo-instance", DEMO_INSTANCE);
  res.setHeader("Cache-Control", "no-store");
  if (req.get("x-demo-replay") === DEMO_INSTANCE) return next(); // our own replayed request
  const browser = req.get("x-demo-browser") ?? "";
  const length = Number(req.get("x-demo-journal"));
  if (!/^[\w-]{8,64}$/.test(browser) || !Number.isInteger(length) || length < 0 || req.path.startsWith("/demo/")) return next();
  let have = applied.get(browser) ?? 0;
  if (have > length) { have = length; applied.set(browser, length); } // the browser cleared its journal
  if (have < length && !req.path.startsWith("/auth/")) {
    // 202 and a header, not 409: the request was not run, but an error status would make every
    // browser print a red "Failed to load resource" line for this normal, expected step.
    res.setHeader("x-demo-replay", "needed");
    res.status(202).json({ error: "demo-replay", applied: have });
    return;
  }
  if (journaled(req)) {
    const token = sessionToken(req);
    if (token) res.setHeader("x-demo-as", token);
    res.on("finish", () => {
      if (res.statusCode < 300) applied.set(browser, Math.max(applied.get(browser) ?? 0, length + 1));
    });
  }
  next();
}

interface Injected { status: number; headers: Record<string, unknown>; body: Buffer }

/** Runs one request through the app in memory and resolves with its status, headers and body. */
function inject(app: Express, e: Entry, DEMO_INSTANCE: string, cookie?: string): Promise<Injected> {
  return new Promise((resolve) => {
    const payload = e.body === undefined ? "" : JSON.stringify(e.body);
    const req = new IncomingMessage(new Socket());
    req.method = e.method;
    req.url = e.path;
    req.headers = {
      host: "demo.replay",
      "content-type": "application/json",
      "content-length": String(Buffer.byteLength(payload)),
      "x-demo-replay": DEMO_INSTANCE,
      ...(e.as ? { cookie: `th_session=${e.as}` } : cookie ? { cookie } : {}),
    };
    req.push(payload);
    req.push(null);
    const res = new ServerResponse(req);
    const chunks: Buffer[] = [];
    const keep = (c: unknown) => { if (c && typeof c !== "function") chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))); };
    const write = res.write.bind(res) as (...a: unknown[]) => boolean;
    res.write = ((...a: unknown[]) => { keep(a[0]); return write(...a); }) as ServerResponse["write"];
    const end = res.end.bind(res) as (...a: unknown[]) => ServerResponse;
    let done = false;
    const finish = (status: number) => { if (!done) { done = true; resolve({ status, headers: res.getHeaders(), body: Buffer.concat(chunks) }); } };
    res.end = ((...a: unknown[]) => {
      keep(a[0]);
      const out = end(...a);
      finish(res.statusCode);
      return out;
    }) as ServerResponse["end"];
    setTimeout(() => finish(504), 10_000);
    (app as unknown as (q: IncomingMessage, s: ServerResponse) => void)(req, res);
  });
}

/**
 * POST /api/demo/replay { browser, entries, then? }: apply what this instance has not seen yet.
 * With then ({ method, path, body }), also run that request (as the caller) and answer with its result.
 */
function replayRoute(app: Express, instance: string, applied: Map<string, number>) {
  let chain: Promise<unknown> = Promise.resolve(); // one replay at a time per instance
  return (req: Request, res: Response): void => {
    const { browser, entries, then } = req.body as { browser?: unknown; entries?: unknown; then?: Entry };
    if (typeof browser !== "string" || !/^[\w-]{8,64}$/.test(browser) || !Array.isArray(entries) || entries.length > MAX_ENTRIES) {
      res.status(400).json({ error: "Bad replay request." });
      return;
    }
    const run = async () => {
      const from = applied.get(browser) ?? 0;
      let failed = 0;
      for (let i = from; i < entries.length; i++) {
        const e = entries[i] as Entry;
        const ok = e && typeof e.method === "string" && typeof e.path === "string" && e.path.startsWith("/api/") && !e.path.startsWith("/api/demo/");
        if (!ok || (await inject(app, e, instance)).status >= 300) failed++;
      }
      applied.set(browser, entries.length);
      const summary = { applied: entries.length, replayed: Math.max(0, entries.length - from), failed };
      if (!then) return { summary };
      const fine = typeof then.method === "string" && typeof then.path === "string" && then.path.startsWith("/api/") && !then.path.startsWith("/api/demo/");
      if (!fine) return { summary, answer: { status: 400, headers: { "content-type": "application/json" }, body: Buffer.from(JSON.stringify({ error: "Bad replay request." })) } };
      const answer = await inject(app, { method: then.method.toUpperCase(), path: then.path, body: then.body }, instance, req.get("cookie") ?? undefined);
      const write = then.method.toUpperCase() !== "GET" && then.method.toUpperCase() !== "HEAD" && !then.path.startsWith("/api/auth/");
      if (write && answer.status < 300) {
        applied.set(browser, entries.length + 1);
        const token = sessionToken(req);
        if (token) answer.headers["x-demo-as"] = token;
      }
      return { summary, answer };
    };
    const p = chain.then(run, run);
    chain = p.catch(() => undefined);
    p.then(({ summary, answer }) => {
      if (!answer) { res.json(summary); return; }
      for (const k of ["content-type", "set-cookie", "x-demo-as"]) if (answer.headers[k] !== undefined) res.setHeader(k, answer.headers[k] as string | string[]);
      res.status(answer.status).send(answer.body);
    }, (err: Error) => res.status(500).json({ error: err.message }));
  };
}
