// Starts the HTTPS listener next to the plain HTTP one, using the local CA's certificate.
import { createServer, type Server } from "node:https";
import type { RequestListener } from "node:http";
import type { Config } from "../config.ts";
import { ensureTls, type TlsMaterial } from "./tls-store.ts";
import { setupInfo } from "./setup-routes.ts";

/** Returns the HTTPS server, or null when HTTPS is off or the certificate could not be made. */
export function startHttps(app: RequestListener, config: Config): Server | null {
  if (!config.https) return null;
  let tls: TlsMaterial;
  try {
    tls = ensureTls(config.tlsDir);
  } catch (err) {
    console.error(`  HTTPS disabled: could not prepare the certificate (${(err as Error).message}).`);
    return null;
  }
  if (tls.createdCa) console.log(`  Created a new local certificate authority in ${config.tlsDir}`);
  if (tls.renewedServer) console.log(`  Issued a server certificate for: ${tls.names.join(", ")}`);
  const server = createServer({ key: tls.key, cert: tls.cert }, app);
  server.on("error", (err: NodeJS.ErrnoException) => {
    const why = err.code === "EADDRINUSE" ? `port ${config.httpsPort} is in use (set HTTPS_PORT)` : err.message;
    console.error(`  HTTPS not available: ${why}. Plain HTTP still works.`);
  });
  server.listen(config.httpsPort, config.host, () => printAddresses(config));
  return server;
}

export function printAddresses(config: Config): void {
  const info = setupInfo(config);
  const urls = config.https ? info.httpsUrls : info.httpUrls;
  console.log("");
  if (urls.length === 0) {
    console.log("  No Wi-Fi/LAN address yet. Turn on Mobile Hotspot or join the school Wi-Fi, then restart.");
    const port = config.https ? `https://${info.hotspotIp}:${config.httpsPort}` : `http://${info.hotspotIp}:${config.port}`;
    console.log(`  (With Windows Mobile Hotspot the address is ${port})`);
  } else {
    console.log(config.https ? "  Students open (after installing the certificate):" : "  Students open:");
    for (const u of urls) console.log(`    ${u}`);
  }
  const first = info.httpUrls[0] ?? `http://localhost:${config.port}`;
  console.log(`  Phone setup page: ${first}/setup`);
  console.log("");
}
