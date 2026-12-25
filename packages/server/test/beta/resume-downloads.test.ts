// (G9.99 แชมป์ E 25 ธ.ค. 2026) ดาวน์โหลดที่โดนตัดต่อได้: ETag แบบแข็งจากเนื้อไฟล์ · Accept-Ranges · 206 · If-Range · 416
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { createServer, get, request, type IncomingHttpHeaders, type Server } from "node:http";
import { mkdirSync, mkdtempSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mountBetaHttp } from "../../src/beta/http.ts";
import { fileKey, ifRangeAllows, noneMatch, parseRange, strongTag } from "../../src/beta/static-file.ts";

const roots: string[] = [];
const servers: Server[] = [];
const PICTURE = randomBytes(1_536_000); // ~1.5 MB ภาพ
const SMALL = Buffer.from("0123456789abcdefghijklmnopqrstuvwxyz");

async function serve(files: Record<string, Buffer | string>): Promise<{ base: string; dist: string }> {
  const dist = mkdtempSync(join(tmpdir(), "upclass-resume-"));
  roots.push(dist);
  writeFileSync(join(dist, "index.html"), "<!doctype html>");
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(join(dist, p, ".."), { recursive: true });
    writeFileSync(join(dist, p), body);
  }
  let mw: ((req: never, res: never, next: () => void) => void) | undefined;
  mountBetaHttp({ use: (fn) => void (mw = fn as never) }, { production: false, version: "test", clientDist: dist });
  const server = createServer((req, res) => mw!(req as never, res as never, () => {
    res.statusCode = 404;
    res.end();
  }));
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const addr = server.address();
  return { base: `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`, dist };
}

let A: { base: string; dist: string };
before(async () => {
  A = await serve({ "art/v64/big.png": PICTURE, "art/small.txt": SMALL, "assets/main-abc.js": "console.log(1)", "art/empty.png": Buffer.alloc(0) });
});
after(async () => {
  for (const s of servers) await new Promise<void>((done) => s.close(() => done()));
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

interface Got {
  status: number;
  headers: IncomingHttpHeaders;
  body: Buffer;
}
function hit(url: string, headers: Record<string, string> = {}, method = "GET"): Promise<Got> {
  return new Promise((done, fail) => {
    const req = request(url, { method, headers }, (res) => {
      const parts: Buffer[] = [];
      res.on("data", (c: Buffer) => parts.push(c));
      res.on("end", () => done({ status: res.statusCode!, headers: res.headers, body: Buffer.concat(parts) }));
    });
    req.on("error", fail);
    req.end();
  });
}
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

test("G9.99 parseRange: one range is served (clamped to the file), several or malformed ones mean the whole file, ranges past the end are 416", () => {
  assert.deepEqual(parseRange("bytes=0-99", 1000), { start: 0, end: 99 });
  assert.deepEqual(parseRange("bytes=900-", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseRange("bytes=-100", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseRange("bytes=-5000", 1000), { start: 0, end: 999 }, "ขอท้ายไฟล์เกินขนาด = ทั้งไฟล์");
  assert.deepEqual(parseRange("bytes=990-5000", 1000), { start: 990, end: 999 }, "ปลายเกินไฟล์ตัดถึงไบต์สุดท้าย");
  assert.deepEqual(parseRange(" Bytes = 5-5 ", 1000), { start: 5, end: 5 });
  assert.equal(parseRange("bytes=1000-", 1000), "unsatisfiable");
  assert.equal(parseRange("bytes=1000-2000", 1000), "unsatisfiable");
  assert.equal(parseRange("bytes=-0", 1000), "unsatisfiable");
  assert.equal(parseRange("bytes=0-", 0), "unsatisfiable", "ไฟล์ว่างไม่มีไบต์ให้ส่ง");
  for (const h of [undefined, "", "items=0-5", "bytes=", "bytes=-", "bytes=5-1", "bytes=a-b", "bytes=0-1,5-6", "bytes=0-1, 1000-"]) {
    assert.equal(parseRange(h, 1000), undefined, String(h));
  }
});

test("G9.99 validators: If-None-Match compares weakly (a tunnel's W/ still gets 304), If-Range only matches the same strong tag", () => {
  const tag = strongTag(createHash("sha256").update("x").digest(), 1);
  assert.match(tag, /^"[0-9a-f]+-[A-Za-z0-9_-]{22}"$/);
  assert.ok(noneMatch(tag, tag) && noneMatch(`W/${tag}`, tag) && noneMatch(`"other", ${tag}`, tag) && noneMatch("*", tag));
  assert.ok(!noneMatch(undefined, tag) && !noneMatch('"other"', tag));
  assert.ok(ifRangeAllows(undefined, tag) && ifRangeAllows(tag, tag) && ifRangeAllows(` ${tag} `, tag));
  assert.ok(!ifRangeAllows(`W/${tag}`, tag), "If-Range แบบอ่อนไม่นับ");
  assert.ok(!ifRangeAllows('"old"', tag));
  assert.ok(!ifRangeAllows("Fri, 25 Dec 2026 10:00:00 GMT", tag), "วันที่ไม่นับ (ไม่ส่ง Last-Modified)");
  const st = statSync(join(A.dist, "art", "small.txt"));
  assert.notEqual(fileKey(st), fileKey({ ...st, ctimeMs: st.ctimeMs + 1 }), "ctime เปลี่ยน = คำนวณใหม่");
});

test("G9.99 whole file: strong ETag from the content, Accept-Ranges, cache headers and HEAD as before", async () => {
  const r = await hit(`${A.base}/art/v64/big.png`);
  assert.equal(r.status, 200);
  assert.equal(r.headers["accept-ranges"], "bytes");
  assert.equal(r.headers["content-length"], String(PICTURE.length));
  assert.equal(r.headers["cache-control"], "no-cache");
  assert.equal(r.headers["content-type"], "image/png");
  assert.equal(r.headers["content-encoding"], undefined, "ไม่บีบอัด");
  assert.equal(r.headers["x-content-type-options"], "nosniff");
  const etag = r.headers.etag!;
  assert.ok(!etag.startsWith("W/") && /^".+"$/.test(etag), etag);
  assert.equal(etag, strongTag(createHash("sha256").update(PICTURE).digest(), PICTURE.length), "ETag = ขนาด + sha256 ของเนื้อไฟล์");
  assert.equal(sha(r.body), sha(PICTURE));
  const head = await hit(`${A.base}/art/v64/big.png`, {}, "HEAD");
  assert.deepEqual([head.status, head.body.length, head.headers["content-length"], head.headers.etag, head.headers["accept-ranges"]], [200, 0, String(PICTURE.length), etag, "bytes"]);
  const js = await hit(`${A.base}/assets/main-abc.js`, { Range: "bytes=0-6" });
  assert.deepEqual([js.status, js.headers["cache-control"], js.body.toString()], [206, "public, max-age=31536000, immutable", "console"], "แคชถาวรของ assets คงเดิมใน 206");
  assert.equal((await hit(`${A.base}/art/v64/../../../etc/passwd`)).status, 404, "ที่อยู่ออกนอก dist ยังไม่ได้");
  assert.equal((await hit(`${A.base}/art/v64/..%2f..%2f..%2fetc%2fpasswd`)).status, 404);
});

test("G9.99 304 stays: same tag (strong, weak from a tunnel, or in a list) answers 304 before any range", async () => {
  const etag = (await hit(`${A.base}/art/small.txt`)).headers.etag!;
  for (const inm of [etag, `W/${etag}`, `"zzz", ${etag}`]) {
    const r = await hit(`${A.base}/art/small.txt`, { "If-None-Match": inm, Range: "bytes=0-3" });
    assert.deepEqual([r.status, r.body.length, r.headers.etag, r.headers["accept-ranges"]], [304, 0, etag, "bytes"], inm);
  }
  assert.equal((await hit(`${A.base}/art/small.txt`, { "If-None-Match": '"old"' })).status, 200);
});

test("G9.99 ranges: 206 with Content-Range for one range, 200 for several or a bad If-Range, 416 past the end", async () => {
  const url = `${A.base}/art/small.txt`;
  const etag = (await hit(url)).headers.etag!;
  const r = await hit(url, { Range: "bytes=10-19" });
  assert.deepEqual([r.status, r.headers["content-range"], r.headers["content-length"], r.body.toString()], [206, `bytes 10-19/${SMALL.length}`, "10", "abcdefghij"]);
  assert.equal(r.headers.etag, etag, "206 ส่ง ETag เดียวกัน");
  const tail = await hit(url, { Range: "bytes=-6" });
  assert.deepEqual([tail.status, tail.body.toString(), tail.headers["content-range"]], [206, "uvwxyz", `bytes 30-35/${SMALL.length}`]);
  const open = await hit(url, { Range: "bytes=30-", "If-Range": etag });
  assert.deepEqual([open.status, open.body.toString()], [206, "uvwxyz"], "If-Range ตรง = ต่อได้");
  for (const ifRange of ['"old-build"', `W/${etag}`, "Fri, 25 Dec 2026 10:00:00 GMT"]) {
    const whole = await hit(url, { Range: "bytes=30-", "If-Range": ifRange });
    assert.deepEqual([whole.status, whole.body.toString(), whole.headers["content-range"]], [200, SMALL.toString(), undefined], ifRange);
  }
  const multi = await hit(url, { Range: "bytes=0-1,5-6" });
  assert.deepEqual([multi.status, multi.body.toString()], [200, SMALL.toString()], "หลายช่วง = ทั้งไฟล์");
  const bad = await hit(url, { Range: "bytes=99-" });
  assert.deepEqual([bad.status, bad.headers["content-range"], bad.headers["content-length"], bad.body.length], [416, `bytes */${SMALL.length}`, "0", 0]);
  const empty = await hit(`${A.base}/art/empty.png`, { Range: "bytes=0-" });
  assert.equal(empty.status, 416, "ไฟล์ว่าง");
  assert.deepEqual([(await hit(`${A.base}/art/empty.png`)).status, (await hit(`${A.base}/art/empty.png`)).body.length], [200, 0]);
  const headRange = await hit(url, { Range: "bytes=0-3" }, "HEAD");
  assert.deepEqual([headRange.status, headRange.headers["content-length"], headRange.body.length], [200, String(SMALL.length), 0], "HEAD ไม่สนใจ Range");
});

/** ดาวน์โหลดแล้วตัดเมื่อได้อย่างน้อย cutAt ไบต์ (เหมือนผู้เล่นเปลี่ยนหน้า) · คืนไบต์ที่ได้และ ETag */
function cutDownload(url: string, cutAt: number): Promise<{ got: Buffer; etag: string }> {
  return new Promise((done, fail) => {
    const parts: Buffer[] = [];
    let n = 0;
    const req = get(url, (res) => {
      const etag = res.headers.etag!;
      res.on("data", (c: Buffer) => {
        parts.push(c);
        n += c.length;
        if (n >= cutAt) {
          req.destroy();
          done({ got: Buffer.concat(parts), etag });
        }
      });
      res.on("end", () => fail(new Error("ไม่โดนตัด")));
    });
    req.on("error", () => {});
  });
}

test("G9.99 a picture cut halfway resumes from where it stopped and the joined bytes equal the original (sha256)", async () => {
  const url = `${A.base}/art/v64/big.png`;
  const { got, etag } = await cutDownload(url, 400_000);
  assert.ok(got.length >= 400_000 && got.length < PICTURE.length, String(got.length));
  const rest = await hit(url, { Range: `bytes=${got.length}-`, "If-Range": etag });
  assert.equal(rest.status, 206);
  assert.equal(rest.headers["content-range"], `bytes ${got.length}-${PICTURE.length - 1}/${PICTURE.length}`);
  assert.equal(rest.body.length, PICTURE.length - got.length, "ได้เฉพาะส่วนที่ขาด");
  assert.equal(sha(Buffer.concat([got, rest.body])), sha(PICTURE));
});

test("G9.99 a rebuild between the cut and the resume never mixes two versions: same size and time, new tag, whole new file", async () => {
  const B = await serve({ "art/v64/big.png": PICTURE });
  const file = join(B.dist, "art", "v64", "big.png");
  const url = `${B.base}/art/v64/big.png`;
  const T = new Date("2026-12-25T03:00:00Z"); // เวลาเต็มวินาที: ตั้งซ้ำได้ตรงทุกระบบไฟล์
  utimesSync(file, T, T);
  const { got, etag } = await cutDownload(url, 300_000);
  // build ใหม่: เนื้อต่าง ขนาดเท่าเดิม และตั้งเวลาแก้ไขกลับเป็นค่าเดิม (เครื่องมือคัดลอกที่คงเวลาเดิม)
  const before = statSync(file);
  const next = Buffer.from(PICTURE);
  next.writeUInt8(next.readUInt8(123_456) ^ 0xff, 123_456);
  writeFileSync(file, next);
  utimesSync(file, T, T);
  assert.equal(statSync(file).mtimeMs, before.mtimeMs);
  assert.equal(statSync(file).size, before.size);
  const r = await hit(url, { Range: `bytes=${got.length}-`, "If-Range": etag });
  assert.equal(r.status, 200, "ETag เก่าไม่ตรงแล้ว: ส่งทั้งไฟล์ใหม่ ไม่ต่อของเก่า");
  assert.notEqual(r.headers.etag, etag);
  assert.equal(sha(r.body), sha(next));
  // สอง build แยกโฟลเดอร์ ขนาดและเวลาเดียวกัน เนื้อต่าง = ETag ต่าง
  const C = await serve({ "art/v64/big.png": PICTURE });
  utimesSync(join(C.dist, "art", "v64", "big.png"), T, T);
  const tagB = (await hit(url, {}, "HEAD")).headers.etag;
  const tagC = (await hit(`${C.base}/art/v64/big.png`, {}, "HEAD")).headers.etag;
  assert.notEqual(tagB, tagC);
  assert.equal(tagC, etag, "เนื้อเดียวกัน = ETag เดียวกัน (build ซ้ำที่ไม่เปลี่ยนภาพไม่ทิ้งแคช)");
});

test("G9.99 a file removed by a rebuild after the path was resolved is a 404, not a crash", async () => {
  const D = await serve({ "art/gone.png": SMALL });
  rmSync(join(D.dist, "art", "gone.png"));
  assert.equal((await hit(`${D.base}/art/gone.png`)).status, 404);
});
