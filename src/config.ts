// Loads .env (if present) into process.env without overriding existing values,
// then exposes a typed, validated config object. No secrets live in code.
import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export type AiBackend = "claude" | "codex";

export interface Config {
  port: number;
  host: string;
  dataDir: string;
  uploadsDir: string;
  dbPath: string;
  aiBackend: AiBackend;
  aiTimeoutMs: number;
  teacherPassword: string;
  teacherPasswordIsDefault: boolean;
  /** HTTPS server for installable PWA on the LAN (off with HTTPS=0, always off in demo). */
  https: boolean;
  httpsPort: number;
  tlsDir: string;
  /** Demo mode (DEMO=1): temp data, seeded demo students, password shown on the sign-in page. */
  demo: boolean;
}

/** Password used in demo mode when TEACHER_PASSWORD is not set. */
export const DEMO_PASSWORD = "demo";

function loadDotEnv(path: string): void {
  if (!existsSync(path)) return;
  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function intFrom(value: string | undefined, fallback: number): number {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function loadConfig(cwd = process.cwd()): Config {
  loadDotEnv(resolve(cwd, ".env"));
  const env = process.env;
  const backend = (env.AI_BACKEND ?? "claude").toLowerCase();
  const aiBackend: AiBackend = backend === "codex" ? "codex" : "claude";
  const demo = env.DEMO === "1" || env.DEMO?.toLowerCase() === "true";
  const defaultDir = demo ? join(tmpdir(), "teacher-helper-demo") : "./data";
  const dataDir = resolve(cwd, env.DATA_DIR?.trim() || defaultDir);
  const teacherPassword = env.TEACHER_PASSWORD?.trim() || (demo ? DEMO_PASSWORD : "change-me");
  return {
    port: intFrom(env.PORT, 3000),
    host: env.HOST?.trim() || "0.0.0.0",
    dataDir,
    uploadsDir: resolve(dataDir, "uploads"),
    dbPath: resolve(dataDir, "teacher-helper.db"),
    aiBackend,
    aiTimeoutMs: intFrom(env.AI_TIMEOUT_SECONDS, 120) * 1000,
    teacherPassword,
    teacherPasswordIsDefault: teacherPassword === "change-me",
    https: !demo && env.HTTPS !== "0" && env.HTTPS?.toLowerCase() !== "false",
    httpsPort: intFrom(env.HTTPS_PORT, 3443),
    tlsDir: resolve(dataDir, "tls"),
    demo,
  };
}
