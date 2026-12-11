// Builds and signs X.509 v3 certificates with node:crypto only (EC P-256, ECDSA-SHA256).
import { createHash, generateKeyPairSync, randomBytes, sign, type KeyObject } from "node:crypto";
import { bitString, explicit, int, oid, seq, set, time, toPem, uint, utf8 } from "./der.ts";
import {
  authorityKeyId, basicConstraints, extKeyUsageServerAuth, KU, keyUsage,
  nameConstraints, subjectAltName, subjectKeyId,
} from "./extensions.ts";

const ECDSA_SHA256 = seq(oid("1.2.840.10045.4.3.2"));
const DAY = 24 * 60 * 60 * 1000;

export interface KeyPair {
  privateKey: KeyObject;
  publicKey: KeyObject;
}

export interface Issued {
  certPem: string;
  certDer: Buffer;
  keyPem: string;
}

export function newKeyPair(): KeyPair {
  return generateKeyPairSync("ec", { namedCurve: "P-256" });
}

/** Name ::= SEQUENCE OF RDN; we use O and CN as UTF8Strings. */
export function distinguishedName(cn: string, org = "Teacher Helper"): Buffer {
  return seq(set(seq(oid("2.5.4.10"), utf8(org))), set(seq(oid("2.5.4.3"), utf8(cn))));
}

/** SHA-1 of the public key point (RFC 5280 4.2.1.2 method 1). */
export function keyId(publicKey: KeyObject): Buffer {
  const jwk = publicKey.export({ format: "jwk" });
  const point = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x ?? "", "base64url"), Buffer.from(jwk.y ?? "", "base64url")]);
  return createHash("sha1").update(point).digest();
}

function serial(): Buffer {
  const b = randomBytes(16);
  b[0] = ((b[0] ?? 0) & 0x7f) | 0x01; // positive and never zero
  return uint(b);
}

interface TbsInput {
  subject: Buffer;
  issuer: Buffer;
  notBefore: Date;
  notAfter: Date;
  publicKey: KeyObject;
  extensions: Buffer[];
}

function signCert(tbs: TbsInput, signer: KeyObject): Buffer {
  const spki = tbs.publicKey.export({ type: "spki", format: "der" });
  const body = seq(
    explicit(0, int(2)), // version v3
    serial(),
    ECDSA_SHA256,
    tbs.issuer,
    seq(time(tbs.notBefore), time(tbs.notAfter)),
    tbs.subject,
    spki,
    explicit(3, seq(...tbs.extensions)),
  );
  const signature = sign("sha256", body, signer); // DER-encoded ECDSA signature
  return seq(body, ECDSA_SHA256, bitString(signature));
}

function issued(der: Buffer, key: KeyObject): Issued {
  return {
    certDer: der,
    certPem: toPem("CERTIFICATE", der),
    keyPem: key.export({ type: "pkcs8", format: "pem" }).toString(),
  };
}

export const CA_NAME = "Teacher Helper Local CA";

/** Self-signed root valid ~10 years, limited by name constraints to private IPs and the given host names. */
export function createCa(opts: { now?: Date; dnsNames: string[] }): Issued & { keys: KeyPair } {
  const now = opts.now ?? new Date();
  const keys = newKeyPair();
  const name = distinguishedName(CA_NAME);
  const der = signCert({
    subject: name,
    issuer: name,
    notBefore: new Date(now.getTime() - DAY),
    notAfter: new Date(now.getTime() + 3650 * DAY),
    publicKey: keys.publicKey,
    extensions: [
      basicConstraints(true),
      keyUsage([KU.keyCertSign, KU.cRLSign]),
      subjectKeyId(keyId(keys.publicKey)),
      nameConstraints(opts.dnsNames),
    ],
  }, keys.privateKey);
  return { ...issued(der, keys.privateKey), keys };
}

/** Server (leaf) certificate signed by the CA, valid 397 days (under Apple's 398-day cap). */
export function createServerCert(opts: { ca: KeyPair; names: string[]; now?: Date }): Issued {
  const now = opts.now ?? new Date();
  const keys = newKeyPair();
  const der = signCert({
    subject: distinguishedName("Teacher Helper server"),
    issuer: distinguishedName(CA_NAME),
    notBefore: new Date(now.getTime() - 60 * 60 * 1000),
    notAfter: new Date(now.getTime() + 397 * DAY),
    publicKey: keys.publicKey,
    extensions: [
      basicConstraints(false),
      keyUsage([KU.digitalSignature]), // EC key: no keyEncipherment
      extKeyUsageServerAuth(),
      subjectAltName(opts.names),
      subjectKeyId(keyId(keys.publicKey)),
      authorityKeyId(keyId(opts.ca.publicKey)),
    ],
  }, opts.ca.privateKey);
  return issued(der, keys.privateKey);
}
