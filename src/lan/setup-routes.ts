// /setup/*: helps students trust the local CA and find the HTTPS address.
// The page itself (src/web/setup.html) is served by express.static.
import { Router, type Request, type Response } from "express";
import { existsSync } from "node:fs";
import type { Config } from "../config.ts";
import { HOTSPOT_IP, studentIPs } from "./addresses.ts";
import { tlsPaths } from "./tls-store.ts";

export function setupInfo(config: Config, ips = studentIPs()) {
  const caAvailable = config.https && existsSync(tlsPaths(config.tlsDir).caDer);
  return {
    https: config.https,
    demo: config.demo,
    caAvailable,
    port: config.port,
    httpsPort: config.httpsPort,
    hotspotIp: HOTSPOT_IP,
    httpsUrls: config.https ? ips.map((ip) => `https://${ip}:${config.httpsPort}`) : [],
    httpUrls: ips.map((ip) => `http://${ip}:${config.port}`),
  };
}

export function setupRoutes(config: Config): Router {
  const r = Router();
  const paths = tlsPaths(config.tlsDir);

  r.get("/info", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(setupInfo(config));
  });

  const sendCa = (file: string, type: string, name: string) =>
    (_req: Request, res: Response): void => {
      if (!config.https || !existsSync(file)) {
        res.status(404).type("text/plain").send("No local certificate here (HTTPS is turned off).");
        return;
      }
      res.setHeader("Content-Type", type);
      res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
      res.setHeader("Cache-Control", "no-store");
      res.sendFile(file);
    };

  r.get("/ca.crt", sendCa(paths.caDer, "application/x-x509-ca-cert", "teacher-helper-ca.crt"));
  r.get("/ca.pem", sendCa(paths.caCert, "application/x-pem-file", "teacher-helper-ca.pem"));
  return r;
}
