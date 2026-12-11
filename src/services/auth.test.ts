import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import type { Request, Response } from "express";
import { openDatabase } from "../db/connection.ts";
import { upsertStudent } from "../features/students/repo.ts";
import { currentSession, endSession, initSessions, SESSION_TTL_MS, startSession } from "./auth.ts";

/** Just enough of Express's req/res for the cookie code. */
function fakeRes(secure: boolean) {
  const headers: Record<string, string> = {};
  const res = { req: { secure }, setHeader: (k: string, v: string) => void (headers[k] = v) };
  return { res: res as unknown as Response, headers };
}
const reqWith = (cookie: string) => ({ headers: { cookie }, secure: false }) as unknown as Request;
const cookieOf = (setCookie = "") => setCookie.split(";")[0] ?? "";

describe("sessions", () => {
  const db = openDatabase(":memory:");
  upsertStudent(db, { id: "S1", name: "Ana", section: "7-A", pin: "1234" });
  initSessions(db);

  it("stores students for 30 days in SQLite and survives a new store", () => {
    const { res, headers } = fakeRes(false);
    startSession(res, { role: "student", studentId: "S1" });
    const set = headers["Set-Cookie"] ?? "";
    assert.match(set, new RegExp(`Max-Age=${SESSION_TTL_MS.student / 1000}`));
    assert.doesNotMatch(set, /Secure/);
    const row = db.prepare("SELECT token_hash, role, student_id FROM sessions").get() as Record<string, unknown>;
    assert.equal(row.role, "student");
    const token = cookieOf(set).split("=")[1] ?? "";
    assert.equal(row.token_hash, createHash("sha256").update(token).digest("hex"), "only the hash is stored");
    initSessions(db); // like a server restart
    assert.deepEqual(currentSession(reqWith(cookieOf(set))), { role: "student", studentId: "S1" });
  });

  it("gives teachers 12 hours and marks the cookie Secure over HTTPS", () => {
    const { res, headers } = fakeRes(true);
    startSession(res, { role: "teacher", studentId: null });
    const set = headers["Set-Cookie"] ?? "";
    assert.match(set, /Max-Age=43200/);
    assert.match(set, /; Secure/);
    assert.equal(currentSession(reqWith(cookieOf(set)))?.role, "teacher");
  });

  it("ignores expired sessions and ends sessions on logout", () => {
    const { res, headers } = fakeRes(false);
    startSession(res, { role: "student", studentId: "S1" });
    const cookie = cookieOf(headers["Set-Cookie"]);
    db.prepare("UPDATE sessions SET expires_at = ?").run(Date.now() - 1);
    assert.equal(currentSession(reqWith(cookie)), null);

    const fresh = fakeRes(false);
    startSession(fresh.res, { role: "student", studentId: "S1" });
    const c2 = cookieOf(fresh.headers["Set-Cookie"]);
    const out = fakeRes(false);
    endSession(reqWith(c2), out.res);
    assert.match(out.headers["Set-Cookie"] ?? "", /Max-Age=0/);
    assert.equal(currentSession(reqWith(c2)), null);
  });

  it("drops a student's sessions when the student is deleted", () => {
    const { res, headers } = fakeRes(false);
    startSession(res, { role: "student", studentId: "S1" });
    db.prepare("DELETE FROM students WHERE id = 'S1'").run();
    assert.equal(currentSession(reqWith(cookieOf(headers["Set-Cookie"]))), null);
  });
});
