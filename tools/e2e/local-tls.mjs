// A local HTTPS front for the e2e measurements · owner: team G (25 Dec 2026, G9.92/G9.88)
// The production server (tools/beta-start.mjs, UPCLASS_ENV=production) lets new characters in only with an https account
// origin and sets Secure cookies, like the online game behind its tunnel. This front ends TLS on 127.0.0.1 and passes the
// plain bytes to the server (pages, pictures, the game's WebSocket), so the page runs on https://127.0.0.1:<port> and the
// game client picks wss:// by itself (net/endpoint.ts uses the page's protocol).
// - The certificate is made in memory for each run (EC P-256, 127.0.0.1, valid 2 days) and never written to disk.
//   Chrome trusts exactly this key: chromeFlag(front) = --ignore-certificate-errors-spki-list=<sha256 of its public key>
//   (needs --user-data-dir). Not --ignore-certificate-errors: with that, Chrome keeps nothing in its disk cache for the site
//   (G9.88 run 25 Dec: every versioned picture downloaded again), so a second visit could never come from the cache.
//   Node's own checks pass rejectUnauthorized: false.
// - HTTP/1.1 only. The online tunnel speaks HTTP/2 to browsers (one connection, many files at once); here Chrome opens up
//   to 6 connections per host, like plain http before. Put the shared line (shared-line.mjs) in front of this front, so the
//   TLS bytes and handshakes ride the slow line like on the real internet.
import crypto from "node:crypto";
import fs from "node:fs";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import tls from "node:tls";

// ---- a minimal self-signed X.509 certificate (DER by hand: Node can sign but has no certificate builder) ----
const length = (n) => {
  if (n < 128) return Buffer.from([n]);
  const b = [];
  for (let x = n; x; x = Math.floor(x / 256)) b.unshift(x & 255);
  return Buffer.from([0x80 | b.length, ...b]);
};
const der = (tag, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([Buffer.from([tag]), length(body.length), body]); };
const seq = (...p) => der(0x30, ...p);
const int = (b) => der(0x02, b[0] & 0x80 ? Buffer.concat([Buffer.from([0]), b]) : b);
const oid = (s) => {
  const [a, b, ...rest] = s.split(".").map(Number);
  const out = [40 * a + b];
  for (const v of rest) {
    const enc = [];
    for (let x = v; ; x = Math.floor(x / 128)) { enc.unshift(x & 127); if (x < 128) break; }
    for (let i = 0; i < enc.length - 1; i++) enc[i] |= 128;
    out.push(...enc);
  }
  return der(0x06, Buffer.from(out));
};
const utcTime = (d) => der(0x17, Buffer.from(d.toISOString().replace(/[-:T]/g, "").slice(2, 14) + "Z"));
const pem = (label, b) => `-----BEGIN ${label}-----\n${b.toString("base64").match(/.{1,64}/g).join("\n")}\n-----END ${label}-----\n`;

/** { key, cert, spki } (PEM, PEM, base64 sha256 of the public key): a throwaway certificate for 127.0.0.1 (CN and IP SAN), valid from 1 hour ago for 2 days */
export function selfSignedCert(now = new Date()) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const ecdsaSha256 = seq(oid("1.2.840.10045.4.3.2"));
  const name = der(0x31, seq(oid("2.5.4.3"), der(0x0c, Buffer.from("127.0.0.1"))));
  const san = seq(oid("2.5.29.17"), der(0x04, seq(der(0x87, Buffer.from([127, 0, 0, 1])))));
  const tbs = seq(
    der(0xa0, int(Buffer.from([2]))), int(crypto.randomBytes(8)), ecdsaSha256, seq(name),
    seq(utcTime(new Date(now.getTime() - 3600_000)), utcTime(new Date(now.getTime() + 2 * 86400_000))), seq(name),
    publicKey.export({ type: "spki", format: "der" }), der(0xa3, seq(san)),
  );
  const sig = crypto.sign("sha256", tbs, { key: privateKey, dsaEncoding: "der" });
  const spki = crypto.createHash("sha256").update(publicKey.export({ type: "spki", format: "der" })).digest("base64");
  return { key: privateKey.export({ type: "pkcs8", format: "pem" }), cert: pem("CERTIFICATE", seq(tbs, ecdsaSha256, der(0x03, Buffer.from([0]), sig))), spki };
}

/** TLS on 127.0.0.1:<listen port> → plain TCP to 127.0.0.1:<targetPort> · listen(0) picks a free port and returns it */
export function httpsFront(targetPort) {
  const { key, cert, spki } = selfSignedCert();
  const server = tls.createServer({ key, cert, ALPNProtocols: ["http/1.1"] }, (s) => {
    const up = net.connect(targetPort, "127.0.0.1");
    s.setNoDelay(true); up.setNoDelay(true);
    s.pipe(up); up.pipe(s);
    s.on("error", () => up.destroy()); up.on("error", () => s.destroy());
    s.on("close", () => up.destroy()); up.on("close", () => s.destroy());
  });
  server.on("tlsClientError", () => {});
  return {
    cert, spki,
    listen: (port = 0) => new Promise((r, j) => { server.once("error", j); server.listen(port, "127.0.0.1", () => r(server.address().port)); }),
    close: () => server.close(),
  };
}

/** the Chrome flag that trusts this front's certificate (and keeps the disk cache working) */
export const chromeFlag = (front) => `--ignore-certificate-errors-spki-list=${front.spki}`;

/** a port nothing listens on yet (127.0.0.1) */
export const portFree = (port) => new Promise((r) => { const s = net.createServer(); s.once("error", () => r(false)); s.listen(port, "127.0.0.1", () => s.close(() => r(true))); });

/** GET over https without checking the throwaway certificate · { status, headers, bytes, firstByteMs, ms } */
export function httpsGet(url) {
  return new Promise((resolve, reject) => {
    const t = performance.now();
    const req = https.get(url, { rejectUnauthorized: false, agent: false }, (res) => {
      const firstByteMs = performance.now() - t;
      let bytes = 0;
      res.on("data", (c) => { bytes += c.length; });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, bytes, firstByteMs: Math.round(firstByteMs), ms: Math.round(performance.now() - t) }));
    });
    req.on("error", reject);
    req.setTimeout(60_000, () => req.destroy(new Error("timeout " + url)));
  });
}

/**
 * Dry start through the whole chain (page origin → line → front → server), no browser:
 * the sign-up page, the biggest script (speed of the line) and one versioned picture (must be kept by the browser: immutable).
 * Returns lines to print; throws when something the measurement needs is missing.
 */
export async function dryChain(origin, dist) {
  const out = [];
  const page = await httpsGet(`${origin}/account.html`);
  if (page.status !== 200) throw new Error(`sign-up page ${page.status} through ${origin}`);
  out.push(`sign-up page through the chain: ${page.status} · first byte ${page.firstByteMs} ms (TLS handshake + request) · ${page.ms} ms`);
  const assets = path.join(dist, "assets");
  const big = fs.readdirSync(assets).map((f) => ({ f, n: fs.statSync(path.join(assets, f)).size })).sort((a, b) => b.n - a.n)[0];
  if (big) {
    const r = await httpsGet(`${origin}/assets/${big.f}`);
    const kbps = Math.round((r.bytes * 8) / Math.max(1, r.ms - r.firstByteMs));
    out.push(`biggest script ${big.f}: ${(r.bytes / 1e6).toFixed(2)} MB in ${r.ms} ms ≈ ${kbps} kbit/s · ${r.headers["cache-control"]}`);
  }
  const versionsFile = path.join(dist, "art-versions.json");
  if (fs.existsSync(versionsFile)) {
    const versions = JSON.parse(fs.readFileSync(versionsFile, "utf8"));
    const folder = Object.keys(versions).find((k) => fs.existsSync(path.join(dist, "art", k)) && fs.readdirSync(path.join(dist, "art", k)).some((f) => /\.(webp|png|jpg)$/.test(f)));
    const file = folder && fs.readdirSync(path.join(dist, "art", folder)).find((f) => /\.(webp|png|jpg)$/.test(f));
    if (file) {
      const r = await httpsGet(`${origin}/art/${folder}/${encodeURIComponent(file)}?v=${versions[folder]}`);
      const cc = String(r.headers["cache-control"] ?? "");
      out.push(`versioned picture art/${folder}/${file}: ${r.status} · ${cc}`);
      if (!cc.includes("immutable")) throw new Error(`versioned picture is not immutable (${cc}): the browser would ask again`);
    }
  } else out.push("note: no art-versions.json in this build (pictures are no-cache: a second visit asks the server again)");
  return out;
}
