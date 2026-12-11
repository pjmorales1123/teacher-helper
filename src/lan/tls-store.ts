// Keeps the local CA and server certificate in DATA_DIR/tls. The CA is made once;
// the server certificate is remade when the addresses change or it nears expiry.
import { createPrivateKey, createPublicKey, X509Certificate } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { certNames, machineName } from "./addresses.ts";
import { createCa, createServerCert, type KeyPair } from "./x509.ts";

const RENEW_BEFORE_MS = 30 * 24 * 60 * 60 * 1000;

export interface TlsMaterial {
  key: string;
  cert: string;
  caPem: string;
  names: string[];
  createdCa: boolean;
  renewedServer: boolean;
}

export interface TlsOptions {
  now?: Date;
  ips?: string[];
  host?: string | null;
}

export const tlsPaths = (dir: string) => ({
  caKey: join(dir, "ca.key.pem"),
  caCert: join(dir, "ca.crt.pem"),
  caDer: join(dir, "ca.crt"),
  meta: join(dir, "ca.json"),
  key: join(dir, "server.key.pem"),
  cert: join(dir, "server.crt.pem"),
});

function writeSecret(path: string, data: string): void {
  writeFileSync(path, data, { mode: 0o600 });
}

function loadOrCreateCa(dir: string, opts: TlsOptions): { keys: KeyPair; pem: string; dns: string[]; created: boolean } {
  const p = tlsPaths(dir);
  if (existsSync(p.caKey) && existsSync(p.caCert)) {
    const privateKey = createPrivateKey(readFileSync(p.caKey, "utf8"));
    const meta = existsSync(p.meta) ? (JSON.parse(readFileSync(p.meta, "utf8")) as { dnsNames?: string[] }) : {};
    return {
      keys: { privateKey, publicKey: createPublicKey(privateKey) },
      pem: readFileSync(p.caCert, "utf8"),
      dns: meta.dnsNames ?? ["localhost"],
      created: false,
    };
  }
  const host = opts.host === undefined ? machineName() : opts.host;
  const dns = [...new Set(["localhost", "local", ...(host ? [host] : [])])];
  const ca = createCa({ now: opts.now, dnsNames: dns });
  writeSecret(p.caKey, ca.keyPem);
  writeFileSync(p.caCert, ca.certPem);
  writeFileSync(p.caDer, ca.certDer);
  writeFileSync(p.meta, JSON.stringify({ dnsNames: dns }, null, 2));
  return { keys: ca.keys, pem: ca.certPem, dns, created: true };
}

/** Names in a certificate's subjectAltName, e.g. "DNS:localhost, IP Address:127.0.0.1". */
export function sanNames(cert: X509Certificate): string[] {
  return (cert.subjectAltName ?? "")
    .split(", ")
    .map((s) => s.replace(/^(DNS|IP Address):/, ""))
    .filter(Boolean);
}

function serverIsCurrent(dir: string, ca: KeyPair, names: string[], now: Date): boolean {
  const p = tlsPaths(dir);
  if (!existsSync(p.key) || !existsSync(p.cert)) return false;
  try {
    const cert = new X509Certificate(readFileSync(p.cert));
    if (!cert.verify(ca.publicKey)) return false;
    if (new Date(cert.validTo).getTime() - now.getTime() < RENEW_BEFORE_MS) return false;
    const have = new Set(sanNames(cert));
    return have.size === names.length && names.every((n) => have.has(n));
  } catch {
    return false;
  }
}

/** Make sure DATA_DIR/tls holds a CA and a current server certificate. */
export function ensureTls(dir: string, opts: TlsOptions = {}): TlsMaterial {
  mkdirSync(dir, { recursive: true });
  const now = opts.now ?? new Date();
  const p = tlsPaths(dir);
  const ca = loadOrCreateCa(dir, opts);
  if (!existsSync(p.caDer)) writeFileSync(p.caDer, new X509Certificate(ca.pem).raw);
  const names = certNames({ ips: opts.ips, host: opts.host, allowedDns: ca.dns });
  let renewed = false;
  if (!serverIsCurrent(dir, ca.keys, names, now)) {
    const leaf = createServerCert({ ca: ca.keys, names, now });
    writeSecret(p.key, leaf.keyPem);
    writeFileSync(p.cert, leaf.certPem);
    renewed = true;
  }
  return {
    key: readFileSync(p.key, "utf8"),
    cert: readFileSync(p.cert, "utf8"),
    caPem: ca.pem,
    names,
    createdCa: ca.created,
    renewedServer: renewed,
  };
}
