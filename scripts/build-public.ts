// Vercel build step: Vercel serves static files only from public/ (express.static
// is ignored there), so copy the web UI into public/. Not needed for `npm start`.
import { cpSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public");
rmSync(out, { recursive: true, force: true });
cpSync(join(root, "src", "web"), out, { recursive: true });
console.log(`Copied src/web to ${out}`);
