// Teacher Grammar Foundations API, mounted at /api/levels/foundations (teacher sign-in already required).
import { Router } from "express";
import { getSetting, setSetting, type Db } from "../../db/connection.ts";
import { getStudent } from "../../features/students/repo.ts";
import { bad, notFound } from "../../lib/http.ts";
import { sectionParam } from "../../lib/section.ts";
import { todayLocal } from "../dates.ts";
import type { FBank } from "./bank.ts";
import { resetGrammarPlacement } from "./placement.ts";
import { addPart, getState, saveTopic, setState, topicRow } from "./repo.ts";
import { grammarOverview, grammarStudent } from "./teacher-report.ts";
import { bankList, bankTopic, setTopicStatus } from "./teacher-bank.ts";

const TEST_FLAGS = new Set(["ability-jump", "speed-change", "shared-wrong", "pass-then-miss", "rapid"]);

export function foundationsTeacherRoutes(db: Db, bank: FBank): Router {
  const r = Router();
  const student = (id: unknown) => {
    const s = getStudent(db, String(id));
    if (!s) notFound("Student not found.");
    return s;
  };

  r.get("/overview", (req, res) => res.json(grammarOverview(db, bank, sectionParam(req.query.section))));
  r.get("/students/:id", (req, res) => res.json({ student: student(req.params.id), ...grammarStudent(db, bank, String(req.params.id)) }));

  r.post("/students/:id/reset-placement", (req, res) => {
    resetGrammarPlacement(db, student(req.params.id).id);
    res.json({ ok: true });
  });
  /** Put a student on a grammar stage; earlier stages count as passed. */
  r.put("/students/:id/stage", (req, res) => {
    const s = student(req.params.id);
    const stage = Number((req.body as { stage?: unknown }).stage);
    if (!Number.isInteger(stage) || stage < 0 || stage > 7) bad("Pick a stage from 0 to 7.");
    for (let k = 1; k < stage; k++) addPart(db, s.id, k, "grammar", "teacher", todayLocal());
    setState(db, s.id, { stage, placed: 1 });
    res.json({ ok: true });
  });
  /** Assign a topic as a mission: back to the lesson and drills, then into review. */
  r.post("/students/:id/assign", (req, res) => {
    const s = student(req.params.id);
    const t = bank.topic(String((req.body as { topic?: unknown }).topic ?? ""));
    if (!t) bad("Topic not found.");
    const row = topicRow(db, s.id, t.id);
    const fresh = row.state === "new";
    saveTopic(db, { ...row, state: "learning", gate_level: fresh ? 1 : 2, gate_misses: 0, mission: fresh ? 0 : 1, assigned: 1, updated: todayLocal() });
    res.json({ ok: true });
  });
  r.post("/flags/:id/:action", (req, res) => {
    const flag = db.prepare("SELECT * FROM lf_flags WHERE id = ?").get(Number(req.params.id)) as { id: number; student_id: string; kind: string; stage: number | null } | undefined;
    if (!flag) notFound("Flag not found.");
    const action = String(req.params.action);
    if (action === "dismiss") db.prepare("UPDATE lf_flags SET status = 'dismissed' WHERE id = ?").run(flag.id);
    else if (action === "resit") {
      if (flag.stage === null || !TEST_FLAGS.has(flag.kind)) bad("Only a flag about a Challenge or Checkpoint can be re-sat.");
      db.prepare("DELETE FROM lf_rank_parts WHERE student_id = ? AND rank = ? AND part = 'grammar' AND how = 'test'").run(flag.student_id, flag.stage);
      if (getState(db, flag.student_id).stage > flag.stage) setState(db, flag.student_id, { stage: flag.stage });
      db.prepare("UPDATE lf_flags SET status = 'resit' WHERE id = ?").run(flag.id);
    } else bad("Unknown action.");
    res.json({ ok: true });
  });

  r.get("/settings", (_req, res) => res.json({ pin: getSetting(db, "lf_class_pin", ""), grammarRank: getSetting(db, "lf_grammar_rank", "1") === "1" }));
  r.put("/settings", (req, res) => {
    const b = req.body as { pin?: unknown; grammarRank?: unknown };
    if (typeof b.pin === "string") {
      const pin = b.pin.trim();
      if (pin && !/^\d{4,6}$/.test(pin)) bad("Use 4 to 6 digits for the class PIN, or leave it empty.");
      setSetting(db, "lf_class_pin", pin);
    }
    if (typeof b.grammarRank === "boolean") setSetting(db, "lf_grammar_rank", b.grammarRank ? "1" : "0");
    res.json({ ok: true });
  });

  r.get("/bank", (_req, res) => res.json(bankList(db, bank)));
  r.get("/bank/:id", (req, res) => {
    const t = bankTopic(db, bank, String(req.params.id));
    if (!t) notFound("Topic not found.");
    res.json(t);
  });
  r.post("/bank/:id/status", (req, res) => {
    const status = String((req.body as { status?: unknown }).status);
    if (!bank.topic(String(req.params.id))) notFound("Topic not found.");
    if (status !== "approved" && status !== "ai-draft") bad("Status is approved or ai-draft.");
    setTopicStatus(db, String(req.params.id), status);
    res.json({ ok: true });
  });
  return r;
}
