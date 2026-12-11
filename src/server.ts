// Entry point: load config, open the database, start the HTTP server and,
// for the classroom LAN, an HTTPS server with a locally issued certificate.
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { openDatabase } from "./db/connection.ts";
import { printAddresses, startHttps } from "./lan/https.ts";
import { createAiAdapter } from "./services/ai/adapter.ts";
import { createStorage } from "./services/storage.ts";

const config = loadConfig();
const db = openDatabase(config.dbPath);
const app = createApp({
  config,
  db,
  ai: createAiAdapter(config),
  storage: createStorage(config.uploadsDir),
});

const server = app.listen(config.port, config.host, () => {
  console.log(`Teacher Helper running at http://localhost:${config.port}`);
  console.log(`  data:       ${config.dataDir}`);
  console.log(`  AI backend: ${config.aiBackend} (subscription CLI)`);
  if (config.demo) console.log(`  DEMO MODE: demo data only; teacher password shown on the sign-in page.`);
  if (config.teacherPasswordIsDefault) {
    console.log("  NOTE: TEACHER_PASSWORD is not set. Copy .env.example to .env and set one.");
  }
  if (!config.https) printAddresses(config);
});
const secureServer = startHttps(app, config);

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${config.port} is already in use. Set PORT in .env to another port.`);
  } else {
    console.error(err.message);
  }
  process.exit(1);
});

function shutdown(): void {
  secureServer?.close();
  secureServer?.closeAllConnections();
  server.close(() => {
    db.close();
    process.exit(0);
  });
  server.closeAllConnections();
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
