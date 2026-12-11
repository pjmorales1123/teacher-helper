// X.509 v3 extensions used by the local CA and the server certificate.
import { isIPv4 } from "node:net";
import { bool, implicit, implicitSeq, int, namedBits, octets, oid, seq } from "./der.ts";

function ext(id: string, critical: boolean, value: Buffer): Buffer {
  return critical ? seq(oid(id), bool(true), octets(value)) : seq(oid(id), octets(value));
}

export const KU = { digitalSignature: 0, keyEncipherment: 2, keyCertSign: 5, cRLSign: 6 } as const;

export function basicConstraints(ca: boolean): Buffer {
  return ext("2.5.29.19", true, ca ? seq(bool(true), int(0)) : seq());
}

export function keyUsage(bits: number[]): Buffer {
  return ext("2.5.29.15", true, namedBits(bits));
}

export function extKeyUsageServerAuth(): Buffer {
  return ext("2.5.29.37", false, seq(oid("1.3.6.1.5.5.7.3.1")));
}

export function ipBytes(ip: string): Buffer {
  return Buffer.from(ip.split(".").map((p) => Number.parseInt(p, 10)));
}

/** GeneralName for a SAN entry: iPAddress [7] for IPv4 literals, dNSName [2] otherwise. */
function generalName(name: string): Buffer {
  return isIPv4(name) ? implicit(7, ipBytes(name)) : implicit(2, Buffer.from(name, "ascii"));
}

export function subjectAltName(names: string[]): Buffer {
  return ext("2.5.29.17", false, seq(...names.map(generalName)));
}

export function subjectKeyId(id: Buffer): Buffer {
  return ext("2.5.29.14", false, octets(id));
}

export function authorityKeyId(id: Buffer): Buffer {
  return ext("2.5.29.35", false, seq(implicit(0, id)));
}

/** Private ranges the CA may sign for: [network, mask]. */
export const PERMITTED_IP_RANGES: [string, string][] = [
  ["10.0.0.0", "255.0.0.0"],
  ["172.16.0.0", "255.240.0.0"],
  ["192.168.0.0", "255.255.0.0"],
  ["100.64.0.0", "255.192.0.0"],
  ["169.254.0.0", "255.255.0.0"],
  ["127.0.0.0", "255.0.0.0"],
];

/**
 * Name constraints keep the CA from being usable for real websites: it may only
 * sign private IPv4 ranges and the given host names (plus their sub-names).
 */
export function nameConstraints(dnsNames: string[]): Buffer {
  const subtrees = [
    ...dnsNames.map((d) => seq(implicit(2, Buffer.from(d, "ascii")))),
    ...PERMITTED_IP_RANGES.map(([net, mask]) => seq(implicit(7, Buffer.concat([ipBytes(net), ipBytes(mask)])))),
  ];
  return ext("2.5.29.30", true, seq(implicitSeq(0, Buffer.concat(subtrees))));
}

export function ipInPermittedRange(ip: string): boolean {
  const v = ipBytes(ip);
  return PERMITTED_IP_RANGES.some(([net, mask]) => {
    const n = ipBytes(net);
    const m = ipBytes(mask);
    return [0, 1, 2, 3].every((i) => ((v[i] ?? 0) & (m[i] ?? 0)) === (n[i] ?? 0));
  });
}

/** Host name usable as a dNSName (letters, digits, dashes, dots), lower-cased; null if not. */
export function dnsSafe(name: string): string | null {
  const n = name.trim().toLowerCase();
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/.test(n) ? n : null;
}
