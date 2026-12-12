// Hosted demo only (DEMO=1 on Vercel). The demo runs on several short-lived server
// instances, each with its own throwaway database, so progress saved on one instance
// is missing on the next. The browser keeps a journal of its own changes (every
// successful POST/PUT/DELETE). Each request says how long that journal is; an
// instance that has not seen all of it answers 409, the browser sends the journal to
// /api/demo/replay, and the instance replays the missing entries through the app
// itself. The LAN server never mounts any of this.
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
    res.status(409).json({ error: "demo-replay", applied: have });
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

/** Runs one request through the app in memory and resolves with its status code. */
function inject(app: Express, e: Entry, DEMO_INSTANCE: string): Promise<number> {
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
      ...(e.as ? { cookie: `th_session=${e.as}` } : {}),
    };
    req.push(payload);
    req.push(null);
    const res = new ServerResponse(req);
    const end = res.end.bind(res) as (...a: unknown[]) => ServerResponse;
    let done = false;
    res.end = ((...a: unknown[]) => {
      const out = end(...a);
      if (!done) { done = true; resolve(res.statusCode); }
      return out;
    }) as ServerResponse["end"];
    setTimeout(() => { if (!done) { done = true; resolve(504); } }, 10_000);
    (app as unknown as (q: IncomingMessage, s: ServerResponse) => void)(req, res);
  });
}

/** POST /api/demo/replay { browser, entries }: apply what this instance has not seen yet. */
function replayRoute(app: Express, instance: string, applied: Map<string, number>) {
  let chain: Promise<unknown> = Promise.resolve(); // one replay at a time per instance
  return (req: Request, res: Response): void => {
    const { browser, entries } = req.body as { browser?: unknown; entries?: unknown };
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
        if (!ok || (await inject(app, e, instance)) >= 300) failed++;
      }
      applied.set(browser, entries.length);
      return { applied: entries.length, replayed: Math.max(0, entries.length - from), failed };
    };
    const p = chain.then(run, run);
    chain = p.catch(() => undefined);
    p.then((out) => res.json(out), (err: Error) => res.status(500).json({ error: err.message }));
  };
}
