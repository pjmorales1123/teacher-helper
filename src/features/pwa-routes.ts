// Service worker and web app manifest need specific headers to work as a PWA.
import { Router } from "express";
import { join } from "node:path";

export function pwaRoutes(webDir: string): Router {
  const r = Router();

  r.get("/sw.js", (_req, res) => {
    res.setHeader("Content-Type", "text/javascript; charset=utf-8");
    res.setHeader("Service-Worker-Allowed", "/");
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(join(webDir, "sw.js"));
  });

  r.get("/manifest.webmanifest", (_req, res) => {
    res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(join(webDir, "manifest.webmanifest"));
  });

  return r;
}
