// Demo data for DEMO=1 (e.g. the Vercel test copy). Runs only on an empty database.
// Other modules can add their own demo rows with addDemoSeeder().
import type { Db } from "../db/connection.ts";
import { createActivity } from "../features/activities/repo.ts";
import { upsertStudent } from "../features/students/repo.ts";

export const DEMO_SECTION = "Demo 7-A";

export const DEMO_STUDENTS = [
  { id: "DEMO-01", name: "Ana Dela Cruz", pin: "1111" },
  { id: "DEMO-02", name: "Ben Santos", pin: "2222" },
  { id: "DEMO-03", name: "Carla Reyes", pin: "3333" },
  { id: "DEMO-04", name: "Dino Garcia", pin: "4444" },
  { id: "DEMO-05", name: "Ella Mendoza", pin: "5555" },
  { id: "DEMO-06", name: "Franco Lim", pin: "6666" },
] as const;

export type DemoSeeder = (db: Db) => void;
const seeders: DemoSeeder[] = [];

/** Register extra demo rows (runs after the base seed, inside the same transaction). */
export function addDemoSeeder(fn: DemoSeeder): void {
  seeders.push(fn);
}

function isEmpty(db: Db): boolean {
  const row = db.prepare("SELECT COUNT(*) AS n FROM students").get() as { n: number };
  return Number(row.n) === 0;
}

/** Seed the demo section when the database has no students. Returns true if it seeded. */
export function seedDemo(db: Db): boolean {
  if (!isEmpty(db)) return false;
  db.exec("BEGIN");
  try {
    for (const s of DEMO_STUDENTS) upsertStudent(db, { ...s, section: DEMO_SECTION });
    createActivity(db, {
      title: "Demo: Reading reflection",
      component: "WW",
      term: 1,
      max_score: 10,
      formative: 0,
      competencies: "",
      instructions: "Write three sentences about the story you read this week.",
      rubric: "",
      section: DEMO_SECTION,
      due_date: null,
    });
    for (const fn of seeders) fn(db);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return true;
}

/** Demo students with their PINs, for the sign-in page in demo mode only. */
export function demoLogins(db: Db): { id: string; name: string; pin: string }[] {
  return db
    .prepare("SELECT id, name, pin FROM students WHERE section = ? ORDER BY id")
    .all(DEMO_SECTION) as unknown as { id: string; name: string; pin: string }[];
}
