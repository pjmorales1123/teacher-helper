import { strict as assert } from "node:assert";
import { X509Certificate } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { certNames } from "./addresses.ts";
import { ensureTls, sanNames, tlsPaths } from "./tls-store.ts";

const DAY = 864e5;

describe("ensureTls", () => {
  it("creates the CA once and reuses the server cert while nothing changed", () => {
    const dir = mkdtempSync(join(tmpdir(), "th-tls-"));
    const first = ensureTls(dir, { ips: ["192.168.1.20"], host: "teacher-pc" });
    assert.ok(first.createdCa && first.renewedServer);
    const p = tlsPaths(dir);
    for (const f of [p.caKey, p.caCert, p.caDer, p.key, p.cert]) assert.ok(existsSync(f), f);
    assert.deepEqual(first.names, ["192.168.1.20", "192.168.137.1", "127.0.0.1", "localhost", "teacher-pc"]);

    const again = ensureTls(dir, { ips: ["192.168.1.20"], host: "teacher-pc" });
    assert.equal(again.createdCa, false);
    assert.equal(again.renewedServer, false);
    assert.equal(again.cert, first.cert);
    assert.equal(again.caPem, first.caPem);
  });

  it("re-issues the server cert when the IP set changes, keeping the CA", () => {
    const dir = mkdtempSync(join(tmpdir(), "th-tls-"));
    const first = ensureTls(dir, { ips: ["192.168.1.20"], host: null });
    const moved = ensureTls(dir, { ips: ["10.10.0.7"], host: null });
    assert.equal(moved.renewedServer, true);
    assert.equal(moved.caPem, first.caPem);
    const cert = new X509Certificate(moved.cert);
    assert.equal(cert.checkIP("10.10.0.7"), "10.10.0.7");
    assert.equal(cert.checkIP("192.168.1.20"), undefined);
    assert.ok(cert.verify(new X509Certificate(readFileSync(tlsPaths(dir).caCert)).publicKey));
    assert.deepEqual(sanNames(cert), moved.names);
  });

  it("renews when the server cert expires within 30 days", () => {
    const dir = mkdtempSync(join(tmpdir(), "th-tls-"));
    ensureTls(dir, { ips: [], host: null, now: new Date(Date.now() - 380 * DAY) });
    const later = ensureTls(dir, { ips: [], host: null });
    assert.equal(later.renewedServer, true);
    const days = (new Date(new X509Certificate(later.cert).validTo).getTime() - Date.now()) / DAY;
    assert.ok(days > 390);
  });
});

describe("certNames", () => {
  it("keeps private IPs only and host names the CA allows", () => {
    const names = certNames({ ips: ["192.168.0.9", "8.8.8.8"], host: "new-name", allowedDns: ["localhost", "old-name"] });
    assert.deepEqual(names, ["192.168.0.9", "192.168.137.1", "127.0.0.1", "localhost"]);
  });
});
