// Cookie sessions. One teacher (password from .env) and students who sign in with
// their ID and PIN. Sessions are kept in SQLite once initSessions(db) has run.
import { randomBytes, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { Db } from "../db/connection.ts";
import { memoryStore, sqliteStore, type Session, type SessionStore } from "./session-store.ts";

export type { Session } from "./session-store.ts";

const COOKIE = "th_session";
const HOUR = 60 * 60 * 1000;
/** How long a sign-in lasts: students stay signed in for weeks, the teacher for a school day. */
export const SESSION_TTL_MS = { student: 30 * 24 * HOUR, teacher: 12 * HOUR } as const;

let store: SessionStore = memoryStore();

/** Keep sessions in the database so restarts do not sign everyone out. */
export function initSessions(db: Db): void {
  store = sqliteStore(db);
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function readCookie(req: Request): string | null {
  const header = req.headers.cookie ?? "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === COOKIE) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/** `Secure` only when this request came over HTTPS, so plain-http LAN use keeps working. */
function setCookie(res: Response, token: string, maxAgeMs: number): void {
  const secure = res.req?.secure ? "; Secure" : "";
  const maxAge = Math.max(0, Math.floor(maxAgeMs / 1000));
  res.setHeader("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`);
}

export function currentSession(req: Request): Session | null {
  const token = readCookie(req);
  const s = token ? store.get(token, Date.now()) : null;
  return s ? { role: s.role, studentId: s.studentId } : null;
}

export function startSession(res: Response, session: Session): void {
  const token = randomBytes(24).toString("hex");
  const ttl = SESSION_TTL_MS[session.role];
  store.put(token, { ...session, expiresAt: Date.now() + ttl });
  setCookie(res, token, ttl);
}

/**
 * Sliding renewal for students: once a session is past half its life, push the
 * expiry out again so a student who opens the app weekly never gets signed out.
 */
export function refreshSession(req: Request, res: Response): void {
  const token = readCookie(req);
  const now = Date.now();
  const s = token ? store.get(token, now) : null;
  if (!token || !s || s.role !== "student") return;
  const ttl = SESSION_TTL_MS.student;
  if (s.expiresAt - now > ttl / 2) return;
  store.touch(token, now + ttl);
  setCookie(res, token, ttl);
}

export function endSession(req: Request, res: Response): void {
  const token = readCookie(req);
  if (token) store.remove(token);
  setCookie(res, "", 0);
}

export function requireTeacher(req: Request, res: Response, next: NextFunction): void {
  if (currentSession(req)?.role === "teacher") return next();
  res.status(401).json({ error: "Teacher sign-in required." });
}

export function requireStudent(req: Request, res: Response, next: NextFunction): void {
  const s = currentSession(req);
  if (s?.role === "student" && s.studentId) {
    res.locals.studentId = s.studentId;
    return next();
  }
  res.status(401).json({ error: "Student sign-in required." });
}
