// (G9.88 ต่อ 2 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ไฟล์ภาพแมพที่ขอด้วยรหัสของโฟลเดอร์ (?v=) ตรงของตอนนี้ = เก็บแคชถาวร
// กลับมาแมพเดิมไม่ต้องถามเซิร์ฟเวอร์ (เดิม no-cache ทุกไฟล์: ทุ่ง ~70 ครั้ง ครั้งละ 145–245 ms ผ่านอุโมงค์)
// ไม่มี v หรือรหัสไม่ตรง = no-cache เหมือนเดิม (ภาพเปลี่ยน = รหัสใหม่ ที่อยู่เก่าไม่ถูกเก็บถาวรกับเนื้อหาใหม่)
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ART_VERSIONS_FILE, artVersionMatches, artVersionsOf, mountBetaHttp } from "../../src/beta/http.ts";

const dist = mkdtempSync(join(tmpdir(), "upclass-art-cache-"));
let server: Server;
let base = "";

before(async () => {
  mkdirSync(join(dist, "assets"), { recursive: true });
  mkdirSync(join(dist, "art", "v64", "ground"), { recursive: true });
  mkdirSync(join(dist, "art", "v71", "map"), { recursive: true });
  writeFileSync(join(dist, "index.html"), "<!doctype html>");
  writeFileSync(join(dist, "assets", "main-abc.js"), "1");
  writeFileSync(join(dist, "art", "v64", "ground", "0-0.webp"), "tile");
  writeFileSync(join(dist, "art", "v71", "map", "meadow-01.webp"), "map");
  writeFileSync(join(dist, "art", "v109-base.png"), "png");
  writeFileSync(join(dist, ART_VERSIONS_FILE), JSON.stringify({ v64: "aaaa11112222", v71: "bbbb33334444" }));
  let mw: ((req: never, res: never, next: () => void) => void) | undefined;
  mountBetaHttp({ use: (fn) => void (mw = fn as never) }, { production: false, version: "test", clientDist: dist });
  server = createServer((req, res) => mw!(req as never, res as never, () => {
    res.statusCode = 404;
    res.end();
  }));
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const addr = server.address();
  base = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`;
});

after(async () => {
  await new Promise<void>((done) => server.close(() => done()));
  rmSync(dist, { recursive: true, force: true });
});

const cacheOf = async (path: string) => {
  const res = await fetch(base + path);
  await res.arrayBuffer();
  return { status: res.status, cache: res.headers.get("cache-control") };
};

test("G9.88 beta http: an art file asked for with its folder's current version is immutable; no version, an old one or another folder's stays no-cache", async () => {
  const lasting = "public, max-age=31536000, immutable";
  assert.deepEqual(await cacheOf("/art/v64/ground/0-0.webp?v=aaaa11112222"), { status: 200, cache: lasting });
  assert.deepEqual(await cacheOf("/art/v71/map/meadow-01.webp?v=bbbb33334444"), { status: 200, cache: lasting });
  assert.equal((await cacheOf("/art/v64/ground/0-0.webp")).cache, "no-cache", "ไม่มี v = ถามใหม่ทุกครั้งเหมือนเดิม");
  assert.equal((await cacheOf("/art/v64/ground/0-0.webp?v=old000000000")).cache, "no-cache", "รหัสเก่า (ภาพเปลี่ยนแล้ว) = ไม่เก็บถาวร");
  assert.equal((await cacheOf("/art/v64/ground/0-0.webp?v=bbbb33334444")).cache, "no-cache", "รหัสของโฟลเดอร์อื่น");
  assert.equal((await cacheOf("/art/v109-base.png?v=aaaa11112222")).cache, "no-cache", "ไฟล์ที่ไม่อยู่ในโฟลเดอร์ภาพ");
  assert.equal((await cacheOf("/index.html?v=aaaa11112222")).cache, "no-cache");
  assert.equal((await cacheOf("/assets/main-abc.js")).cache, lasting, "ไฟล์ assets เหมือนเดิม");
  const res = await fetch(`${base}/art/v64/ground/0-0.webp?v=aaaa11112222`);
  const etag = res.headers.get("etag")!;
  await res.arrayBuffer();
  const again = await fetch(`${base}/art/v64/ground/0-0.webp?v=aaaa11112222`, { headers: { "if-none-match": etag } });
  assert.equal(again.status, 304, "ETag เหมือนเดิม");
  assert.equal(again.headers.get("cache-control"), lasting);
});

test("G9.88 beta http: the version list is read again when the build rewrites it, and a missing or broken list means no-cache for all", () => {
  const root = mkdtempSync(join(tmpdir(), "upclass-art-ver-"));
  try {
    const file = join(root, "art", "v64", "a.webp");
    assert.deepEqual(artVersionsOf(root), {});
    assert.equal(artVersionMatches(root, file, "v=x1"), false);
    writeFileSync(join(root, ART_VERSIONS_FILE), JSON.stringify({ v64: "x1", bad: 3, empty: "" }));
    assert.deepEqual(artVersionsOf(root), { v64: "x1" }, "เฉพาะรหัสที่เป็นข้อความ");
    assert.equal(artVersionMatches(root, file, "v=x1"), true);
    writeFileSync(join(root, ART_VERSIONS_FILE), JSON.stringify({ v64: "x2-longer" }));
    assert.equal(artVersionMatches(root, file, "v=x1"), false, "build ใหม่: รหัสเก่าไม่ตรงแล้ว");
    assert.equal(artVersionMatches(root, file, "v=x2-longer"), true);
    writeFileSync(join(root, ART_VERSIONS_FILE), "{not json");
    assert.deepEqual(artVersionsOf(root), {});
    assert.equal(artVersionMatches(root, join(root, "..", "art", "v64", "a.webp"), "v=x2-longer", { v64: "x2-longer" }), false, "นอกโฟลเดอร์หน้าเกม");
    assert.equal(artVersionMatches(root, join(root, "art", "v64"), "v=x2-longer", { v64: "x2-longer" }), false, "ตัวโฟลเดอร์เอง");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
