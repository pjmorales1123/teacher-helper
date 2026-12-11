// Where sign-in sessions live. SQLite once initSessions(db) has run (the app does
// this), so students stay signed in across restarts; an in-memory map before that
// (unit tests that never open a database).
import { createHash } from "node:crypto";
import type { Db } from "../db/connection.ts";

export interface Session {
  role: "teacher" | "student";
  studentId: string | null;
}

export interface StoredSession extends Session {
  expiresAt: number; // ms since epoch
}

export interface SessionStore {
  get(token: string, now: number): StoredSession | null;
  put(token: string, s: StoredSession): void;
  touch(token: string, expiresAt: number): void;
  remove(token: string): void;
}

const hash = (token: string): string => createHash("sha256").update(token).digest("hex");

export function memoryStore(): SessionStore {
  const map = new Map<string, StoredSession>();
  return {
    get(token, now) {
      const s = map.get(hash(token));
      if (s && s.expiresAt > now) return s;
      if (s) map.delete(hash(token));
      return null;
    },
    put: (token, s) => void map.set(hash(token), s),
    touch(token, expiresAt) {
      const s = map.get(hash(token));
      if (s) s.expiresAt = expiresAt;
    },
    remove: (token) => void map.delete(hash(token)),
  };
}

interface Row {
  role: "teacher" | "student";
  student_id: string | null;
  expires_at: number;
}

/** Only the SHA-256 of each token is stored, so a copied database cannot sign anyone in. */
export function sqliteStore(db: Db): SessionStore {
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
  const sel = db.prepare("SELECT role, student_id, expires_at FROM sessions WHERE token_hash = ? AND expires_at > ?");
  const ins = db.prepare("INSERT INTO sessions (token_hash, role, student_id, expires_at) VALUES (?, ?, ?, ?)");
  const upd = db.prepare("UPDATE sessions SET expires_at = ? WHERE token_hash = ?");
  const del = db.prepare("DELETE FROM sessions WHERE token_hash = ?");
  const purge = db.prepare("DELETE FROM sessions WHERE expires_at <= ?");
  return {
    get(token, now) {
      const r = sel.get(hash(token), now) as Row | undefined;
      return r ? { role: r.role, studentId: r.student_id, expiresAt: Number(r.expires_at) } : null;
    },
    put(token, s) {
      purge.run(Date.now());
      ins.run(hash(token), s.role, s.studentId, s.expiresAt);
    },
    touch: (token, expiresAt) => void upd.run(expiresAt, hash(token)),
    remove: (token) => void del.run(hash(token)),
  };
}
