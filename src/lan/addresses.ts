// Which addresses this laptop answers on, for the certificate and the startup banner.
import { hostname, networkInterfaces } from "node:os";
import { dnsSafe, ipInPermittedRange } from "./extensions.ts";

/** Windows Mobile Hotspot always gives the laptop this address. */
export const HOTSPOT_IP = "192.168.137.1";

/** Non-internal IPv4 addresses of every network adapter. */
export function lanIPv4s(): string[] {
  const out: string[] = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) {
      if (a.family === "IPv4" && !a.internal && !out.includes(a.address)) out.push(a.address);
    }
  }
  return out;
}

export function machineName(): string | null {
  return dnsSafe(hostname());
}

/**
 * Names for the server certificate: LAN IPs (private ranges only, because the CA
 * is constrained to them), the hotspot IP, loopback, localhost and the host name
 * when the CA allows it.
 */
export function certNames(opts: { ips?: string[]; host?: string | null; allowedDns: string[] }): string[] {
  const ips = [...(opts.ips ?? lanIPv4s()), HOTSPOT_IP, "127.0.0.1"].filter(ipInPermittedRange);
  const host = opts.host === undefined ? machineName() : opts.host;
  const dns = ["localhost", ...(host ? [host] : [])].filter((d) =>
    opts.allowedDns.some((a) => d === a || d.endsWith(`.${a}`)),
  );
  return [...new Set([...ips, ...dns])];
}

/** LAN addresses worth showing to students (no loopback). */
export function studentIPs(ips = lanIPv4s()): string[] {
  return ips.filter(ipInPermittedRange);
}
