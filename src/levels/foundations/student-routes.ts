// Student Grammar Foundations API, mounted at /api/student/levels/foundations.
import { Router } from "express";
import type { Db } from "../../db/connection.ts";
import { bad } from "../../lib/http.ts";
import type { FBank } from "./bank.ts";
import { applyEvent, type FEvent } from "./apply.ts";
import { grammarHome, practicePack, topicPack } from "./home.ts";
import { answerPlacement, placementRoundFor } from "./placement.ts";
import { getState } from "./repo.ts";
import { finishTest, startTest } from "./summative.ts";

export function foundationsStudentRoutes(db: Db, bank: FBank): Router {
  const r = Router();
  const sid = (res: { locals: Record<string, unknown> }) => res.locals.studentId as string;

  r.get("/home", (_req, res) => res.json(grammarHome(db, bank, sid(res))));

  r.get("/placement", (_req, res) => {
    if (getState(db, sid(res)).placed) bad("Grammar placement is already done.");
    res.json(placementRoundFor(db, bank, sid(res)));
  });
  r.post("/placement", (req, res) => {
    if (getState(db, sid(res)).placed) bad("Grammar placement is already done.");
    res.json(answerPlacement(db, bank, sid(res), (req.body as { answers?: unknown }).answers));
  });

  r.get("/topic/:id", (req, res) => {
    const pack = topicPack(db, bank, sid(res), String(req.params.id));
    if (!pack) bad("Topic not found.");
    res.json(pack);
  });
  r.get("/review", (_req, res) => res.json(practicePack(db, bank, sid(res), "review")));
  r.get("/mixed", (_req, res) => res.json(practicePack(db, bank, sid(res), "mixed")));

  /** A batch of practice events, in the order they happened (the offline outbox sends several at once). */
  r.post("/sync", (req, res) => {
    const events = (req.body as { events?: FEvent[] }).events;
    if (!Array.isArray(events) || events.length > 100) bad("Send a list of up to 100 events.");
    const results = events.map((ev) => {
      try { return applyEvent(db, bank, sid(res), ev); } catch (e) { return { eid: ev?.eid, error: (e as Error).message }; }
    });
    res.json({ results, home: grammarHome(db, bank, sid(res)) });
  });

  r.post("/test/:kind/start", (req, res) => {
    const kind = String(req.params.kind);
    if (kind !== "challenge" && kind !== "checkpoint") bad("Unknown test.");
    res.json(startTest(db, bank, sid(res), kind, (req.body as { pin?: unknown }).pin));
  });
  r.post("/test/:id/finish", (req, res) => {
    res.json(finishTest(db, bank, sid(res), Number(req.params.id), (req.body as { answers?: unknown }).answers));
  });
  return r;
}
