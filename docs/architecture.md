# Architecture notes

## Stack
Node 22 + TypeScript run directly (`node src/server.ts`, type stripping),
Express 5, SQLite via `node:sqlite`. No build step, one runtime dependency.

## Request flow
1. `src/web` pages call `/api/*` with `fetch`. Sessions are an HttpOnly cookie
   whose SHA-256 is stored in the `sessions` table (students 30 days with
   sliding renewal, teacher 12 hours; `Secure` only on HTTPS requests), so a
   restart keeps everyone signed in. `src/services/session-store.ts`.
2. Feature routers validate input with `src/lib/http.ts` helpers and throw
   `HttpError`; the app-level handler turns errors into `{ error }` JSON.
3. Repos are thin SQL functions over one shared `DatabaseSync` connection.

## Grading
`src/lib/grade-engine.ts` is pure. For each term and component:
`PS = raw / highest possible * 100`, `WS = PS * weight / 100`,
`IG = sum(WS)`, transmuted via the active preset. Approved effort-claim
points are added to the component raw score, capped at the highest possible.
Only `status = 'approved'` submissions on non-formative activities count.
The final grade is the average of complete terms' transmuted grades.

Transmutation presets are parametric (passing initial → 75, floor 60) so the
SY 2026-27 "70 → 75" rule and a later zero-based rule are both data.

## Sections
`students.section` is free text. `activities.section` is '' (every section)
or one section name. The teacher's picker sends `?section=` to list endpoints
(`src/lib/section.ts`); student endpoints always scope to the student's own
section. New columns are added by `migrate()` in `src/db/connection.ts`.

## AI pre-score
`src/services/ai/cli.ts` spawns `claude -p --output-format json` or
`codex exec` with the prompt on stdin. Image submissions pass the file path
(claude: `--allowedTools Read`; codex: `--image`). The reply is parsed for a
`{score, feedback}` object and stored as a draft; nothing is a grade until the
teacher clicks Approve.

## LEVELS (literacy practice)
`src/levels/` is self-contained. Built-in quests are JSON files in
`src/levels/content/`, validated by `validate.ts` at startup; the server
refuses to start on a bad file. `content.ts` merges them with published
custom quests from `lv_quests`. `engine.ts` grades items; `progression.ts`
holds pass marks, streaks, XP and placement; `mastery.ts` computes per-rank
skill mastery and the "next up" pick; `service.ts` applies an attempt
(XP, level-up, word bank, badges, skill movement). Rank, badge and strand
artwork is inline SVG in `src/web/js/levels-art/`. Student routes live under
`/api/student/levels`, teacher routes under `/api/levels`. `draft.ts` asks the
subscription CLI for a quest draft, which the teacher edits and publishes.
Design, rules and content format: `docs/levels.md`.

## Classroom LAN, HTTPS and PWA
`src/server.ts` starts plain HTTP on `PORT` and, unless `HTTPS=0`, HTTPS on
`HTTPS_PORT`. `src/lan/` builds X.509 certificates with `node:crypto` only
(`der.ts` encoder, `x509.ts` builder): a 10-year local root CA (EC P-256,
name-constrained to private IPv4 ranges, `localhost`, `local` and the host
name) and a 397-day server certificate for every LAN IP plus 192.168.137.1.
`tls-store.ts` keeps them in `DATA_DIR/tls` and reissues the server cert when
the IP set changes or it expires within 30 days. `/setup` explains installing
the CA; `/setup/ca.crt` serves it. `src/web/sw.js` precaches the student shell,
uses stale-while-revalidate for static files, never caches `/api/` and answers
offline API GETs with `503 {"offline": true}`. Steps: `docs/lan-setup.md`.

## Demo / Vercel
`DEMO=1` uses a temp data dir, turns HTTPS off and seeds "Demo 7-A"
(`src/demo/seed.ts`, extend with `addDemoSeeder`). Root `index.ts`
default-exports the app for Vercel. See `docs/deploy-vercel.md`.

## Open items (from the brief)
- Verify the component percentage method against the official E-Class Record.
- Confirm the extra-points policy (currently: added to raw score, capped).
- Student login is ID + PIN as proposed.
