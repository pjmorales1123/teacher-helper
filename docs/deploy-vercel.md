# Demo copy on Vercel

A quick test copy with **demo data only**. Real classes run on the teacher's
laptop (`docs/lan-setup.md`). Not deployed or tested on Vercel yet; the setup
below follows Vercel's Express docs (checked December 2026):
https://vercel.com/docs/frameworks/backend/express

## How it fits Vercel
- **Entry:** Vercel's zero-config Express support looks for `app`, `index` or
  `server` (`.js`/`.ts`…) at the project root or in `src/`, and wants the app as
  a default export or an `app.listen` call. The root `index.ts` imports
  express and does `export default app`, built in demo mode (it sets `DEMO=1`
  if unset). `src/app.ts` and `src/server.ts` also match those names; the docs
  list root files first, which is why the entry is at the root.
- **Static files:** Vercel ignores `express.static()` and serves only `public/`
  from its CDN. The build step `node scripts/build-public.ts` copies `src/web`
  into `public/` (git-ignored). `vercel.json` turns on `cleanUrls` (so
  `/student` serves `student.html`) and sets the service worker / manifest
  headers.
- **Node:** `engines.node` is `>=22.13`, which Vercel maps to its newest
  major (26.x today; 24.x and 22.x are also offered). `node:sqlite` needs
  Node 22.13 or newer, so any of them works.

## Settings
| Setting | Value |
| --- | --- |
| Framework preset | Express (auto-detected from the `express` dependency) |
| Root directory | repository root |
| Install command | default (`npm install`) |
| Build command | `node scripts/build-public.ts` (already in `vercel.json`) |
| Output directory | leave empty / default |
| Node.js version | default (26.x) or 22.x/24.x |
| Env `DEMO` | `1` |
| Env `TEACHER_PASSWORD` | optional; leave unset so the sign-in page can show `demo` |

`vercel.json` in the repository:
```json
{
  "buildCommand": "node scripts/build-public.ts",
  "cleanUrls": true,
  "headers": [ "…/sw.js and /manifest.webmanifest headers…" ]
}
```

## Honest limits
- **Data resets.** The database lives in the function's `/tmp`. Each serverless
  instance has its own copy, a cold start begins from an empty database (the
  demo section is re-seeded), and anything typed in can vanish at any time.
- **Sign-ins can drop** when a request lands on a different instance, because
  sessions are stored in that instance's database.
- **LAN-only features do not apply:** no local certificate, no `/setup`
  certificate download (it answers 404 in demo mode), no HTTPS port. The demo
  is already HTTPS through Vercel, so the app can still be installed from it,
  but offline use there just shows the cached screens.
- **AI pre-scoring does not work** (no `claude`/`codex` CLI on Vercel), and
  photo uploads go to `/tmp` and disappear with the instance.
- Never put real student names or grades in the demo.

## Things to check on the first deploy (unverified)
1. **Runtime files.** LEVELS reads its JSON content from `src/levels/**/content`
   at start-up. Vercel traces files it can see from the code; if the logs show
   `ENOENT` for a `content` folder, those files were not bundled. Fix: move the
   entry to `api/index.ts`, set `"framework": null`, add
   `"functions": { "api/index.ts": { "includeFiles": "src/**" } }` and
   `"rewrites": [{ "source": "/(.*)", "destination": "/api" }]` to `vercel.json`.
2. **TypeScript imports** use `.ts` extensions (`./app.ts`). If Vercel's
   compiler leaves them as-is and the function fails to import, set the project's
   Node version to 24.x or 26.x (which run `.ts` files natively) or use the
   `api/index.ts` layout above.
3. **Entry file.** If Vercel picks `src/app.ts` or `src/server.ts` instead of
   `index.ts`, the build log says which file it used.
