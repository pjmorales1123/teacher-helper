import { strict as assert } from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { int, namedBits, oid, time } from "./der.ts";
import { CA_NAME, createCa, createServerCert } from "./x509.ts";

const hasOpenssl = spawnSync("openssl", ["version"]).status === 0;

describe("DER encoder", () => {
  it("encodes OIDs, integers, named bits and times", () => {
    assert.equal(oid("1.2.840.10045.4.3.2").toString("hex"), "06082a8648ce3d040302");
    assert.equal(int(128).toString("hex"), "02020080");
    assert.equal(int(0).toString("hex"), "020100");
    assert.equal(namedBits([5, 6]).toString("hex"), "03020106"); // keyCertSign + cRLSign
    assert.equal(namedBits([0]).toString("hex"), "03020780"); // digitalSignature
    assert.equal(time(new Date(Date.UTC(2030, 0, 2, 3, 4, 5))).toString("ascii", 2), "300102030405Z");
    assert.equal(time(new Date(Date.UTC(2051, 0, 2, 3, 4, 5))).toString("ascii", 2), "20510102030405Z");
  });
});

describe("local CA and server certificate", () => {
  const now = new Date();
  const ca = createCa({ now, dnsNames: ["localhost", "local", "teacher-pc"] });
  const names = ["192.168.137.1", "10.0.0.5", "127.0.0.1", "localhost", "teacher-pc"];
  const leaf = createServerCert({ ca: ca.keys, names, now });
  const caCert = new X509Certificate(ca.certPem);
  const cert = new X509Certificate(leaf.certPem);

  it("makes a 10-year self-signed CA", () => {
    assert.equal(caCert.ca, true);
    assert.ok(caCert.subject.includes(`CN=${CA_NAME}`));
    assert.equal(caCert.subject, caCert.issuer);
    assert.ok(caCert.verify(caCert.publicKey));
    const years = (new Date(caCert.validTo).getTime() - now.getTime()) / (365 * 864e5);
    assert.ok(years > 9.9 && years < 10.1, `CA years ${years}`);
    assert.deepEqual(new X509Certificate(ca.certDer).raw, caCert.raw);
  });

  it("issues a server cert the CA signed, for every name, valid 397 days", () => {
    assert.equal(cert.ca, false);
    assert.ok(cert.verify(ca.keys.publicKey));
    assert.ok(cert.checkIssued(caCert));
    for (const ip of ["192.168.137.1", "10.0.0.5", "127.0.0.1"]) assert.equal(cert.checkIP(ip), ip);
    assert.equal(cert.checkHost("localhost"), "localhost");
    assert.equal(cert.checkHost("teacher-pc"), "teacher-pc");
    assert.equal(cert.checkIP("8.8.8.8"), undefined);
    assert.equal(cert.checkHost("example.com"), undefined);
    const days = (new Date(cert.validTo).getTime() - now.getTime()) / 864e5;
    assert.ok(days > 396 && days <= 397, `leaf days ${days}`);
    assert.ok(cert.keyUsage?.includes("1.3.6.1.5.5.7.3.1"), "EKU serverAuth");
  });

  it("is accepted by openssl verify (when openssl is installed)", { skip: !hasOpenssl }, () => {
    const dir = mkdtempSync(join(tmpdir(), "th-x509-"));
    writeFileSync(join(dir, "ca.pem"), ca.certPem);
    writeFileSync(join(dir, "leaf.pem"), leaf.certPem);
    const out = execFileSync("openssl", ["verify", "-CAfile", join(dir, "ca.pem"), "-purpose", "sslserver", join(dir, "leaf.pem")]);
    assert.match(out.toString(), /OK/);
    const ipCheck = spawnSync("openssl", ["verify", "-CAfile", join(dir, "ca.pem"), "-verify_ip", "192.168.137.1", join(dir, "leaf.pem")]);
    assert.equal(ipCheck.status, 0, ipCheck.stderr.toString());
  });

  it("name constraints stop the CA from vouching for public sites (openssl)", { skip: !hasOpenssl }, () => {
    const dir = mkdtempSync(join(tmpdir(), "th-x509-"));
    const rogue = createServerCert({ ca: ca.keys, names: ["8.8.8.8", "example.com"], now });
    writeFileSync(join(dir, "ca.pem"), ca.certPem);
    writeFileSync(join(dir, "rogue.pem"), rogue.certPem);
    const res = spawnSync("openssl", ["verify", "-CAfile", join(dir, "ca.pem"), join(dir, "rogue.pem")]);
    assert.notEqual(res.status, 0);
    assert.match(res.stdout.toString() + res.stderr.toString(), /name constraint|subtree violation/i);
  });
});
