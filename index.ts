// Vercel entry (zero-config Express): Vercel looks for index.ts at the project
// root and serves its default-exported Express app as one function. It always
// runs in demo mode: data lives in the function's temporary folder and resets.
// The classroom laptop uses `npm start` (src/server.ts) instead.
import type express from "express";
import { createApp } from "./src/app.ts";
import { loadConfig } from "./src/config.ts";
import { openDatabase } from "./src/db/connection.ts";
import { createAiAdapter } from "./src/services/ai/adapter.ts";
import { createStorage } from "./src/services/storage.ts";

process.env.DEMO ??= "1";
const config = loadConfig();
const db = openDatabase(config.dbPath);
const app: express.Express = createApp({
  config,
  db,
  ai: createAiAdapter(config),
  storage: createStorage(config.uploadsDir),
});

export default app;
