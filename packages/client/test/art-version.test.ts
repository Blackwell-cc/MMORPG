// (G9.88 ต่อ 2 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ที่อยู่ไฟล์ภาพแมพแบบมีรุ่นของโฟลเดอร์ (?v=) ให้เซิร์ฟเวอร์ตอบ immutable
// ภาพในโฟลเดอร์เปลี่ยนแม้ไฟล์เดียว = รหัสใหม่ = ที่อยู่ใหม่ · ไม่ได้ build (vite dev, เทสต์ node) = ที่อยู่เดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ART_VERSIONS, versionedArt } from "../src/art/world/art-version.ts";
import { mapPicture } from "../src/art/ui/v71-art.ts";
import { ART_VERSIONS_FILE, artFolderVersions, artVersions } from "../vite.config.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const V = { v64: "aaaa11112222", v71: "bbbb33334444", "spirit-wreck-01": "cccc55556666" };

test("G9.88 versionedArt adds the folder's version to files under art/<folder>/, after flattening ../ so one file has one address", () => {
  assert.equal(versionedArt("/art/v64/ground/0-0.webp", V), "/art/v64/ground/0-0.webp?v=aaaa11112222");
  assert.equal(versionedArt("/art/hollowwood/../v64/gates/path-west.webp", V), "/art/v64/gates/path-west.webp?v=aaaa11112222", "ไฟล์ของแมพอื่นใช้รหัสของโฟลเดอร์ที่ไฟล์อยู่จริง");
  assert.equal(versionedArt("/art/spirit-wreck-01/props/lamp.webp", V), "/art/spirit-wreck-01/props/lamp.webp?v=cccc55556666");
  assert.equal(versionedArt("art/v71/map/meadow-01.webp", V), "/art/v71/map/meadow-01.webp?v=bbbb33334444");
  assert.equal(versionedArt("http://localhost:2667/art/v64/a.webp", V), "http://localhost:2667/art/v64/a.webp?v=aaaa11112222");
  // คืนเหมือนเดิม
  assert.equal(versionedArt("/art/v93/a.webp", V), "/art/v93/a.webp", "ไม่รู้รหัสของโฟลเดอร์");
  assert.equal(versionedArt("/art/v109-base.png", V), "/art/v109-base.png", "ไฟล์ใต้ art/ ตรง ๆ ไม่อยู่ในโฟลเดอร์");
  assert.equal(versionedArt("/assets/main-abc.js", V), "/assets/main-abc.js");
  assert.equal(versionedArt("/art/v64/a.webp?v=old", V), "/art/v64/a.webp?v=old", "มีคำถามอยู่แล้ว");
  assert.equal(versionedArt("/@fs/D:/npc-lite-v81/idle/a.webp", V), "/@fs/D:/npc-lite-v81/idle/a.webp", "ทางลัดตอนพัฒนา");
});

test("G9.88 without a build there are no versions, so vite dev and node tests keep today's addresses", () => {
  assert.deepEqual(ART_VERSIONS, {});
  assert.equal(versionedArt("/art/v64/ground/0-0.webp"), "/art/v64/ground/0-0.webp");
  assert.equal(mapPicture("meadow-01"), "/art/v71/map/meadow-01.webp");
});

test("G9.88 the map art and the map picture ask for versioned addresses, the same one for the ground and the HUD", () => {
  const art = src("art/world/map-art.ts");
  assert.match(art, /private urlOf\(file: string\): string \{[\s\S]*?return versionedArt\(file\.startsWith\("\/"\) \? file : this\.base \+ file\);/);
  assert.match(art, /fetch\(versionedArt\(this\.base \+ "manifest\.json"\)\)/);
  assert.match(art, /const res = await fetch\(versionedArt\(url\)\);\s*if \(!res\.ok\) throw new Error\(`idle manifest/);
  assert.match(art, /fetch\(versionedArt\(NPC_ART \+ sheet\.file\), \{ cache: "force-cache" \}\)/, "ภาพผู้พูดตัดจากแผ่นท่าพักที่อยู่ในแคชแล้ว: ที่อยู่เดียวกัน");
  assert.match(src("art/ui/v71-art.ts"), /return file \? versionedArt\(MAP_UI_ART \+ file\) : undefined;/);
});

test("G9.88 build: one content hash per art folder; changing, adding or renaming one file changes only that folder's hash", () => {
  const dir = mkdtempSync(join(tmpdir(), "upclass-art-v-"));
  try {
    assert.deepEqual(artFolderVersions(join(dir, "missing")), {});
    mkdirSync(join(dir, "v64", "ground"), { recursive: true });
    mkdirSync(join(dir, "v71"), { recursive: true });
    writeFileSync(join(dir, "v64", "ground", "0-0.webp"), "tile-a");
    writeFileSync(join(dir, "v64", "manifest.json"), "{}");
    writeFileSync(join(dir, "v71", "map.webp"), "map");
    writeFileSync(join(dir, "loose.png"), "x");
    const a = artFolderVersions(dir);
    assert.deepEqual(Object.keys(a).sort(), ["v64", "v71"], "ไฟล์ใต้ art/ ตรง ๆ ไม่มีรหัส");
    assert.match(a.v64!, /^[0-9a-f]{12}$/);
    assert.deepEqual(artFolderVersions(dir), a, "เนื้อหาเดิม = รหัสเดิม");
    writeFileSync(join(dir, "v64", "ground", "0-0.webp"), "tile-b");
    const b = artFolderVersions(dir);
    assert.notEqual(b.v64, a.v64, "ภาพเปลี่ยน = รหัสใหม่");
    assert.equal(b.v71, a.v71, "โฟลเดอร์อื่นเหมือนเดิม");
    renameSync(join(dir, "v64", "ground", "0-0.webp"), join(dir, "v64", "ground", "0-1.webp"));
    assert.notEqual(artFolderVersions(dir).v64, b.v64, "เปลี่ยนชื่อไฟล์ = รหัสใหม่");
    writeFileSync(join(dir, "v71", "new.webp"), "");
    assert.notEqual(artFolderVersions(dir).v71, a.v71, "เพิ่มไฟล์ = รหัสใหม่");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("G9.88 build plugin: the page gets the versions as __UPCLASS_ART_V__ and dist gets art-versions.json for the server; only on build", () => {
  const dir = mkdtempSync(join(tmpdir(), "upclass-art-p-"));
  try {
    mkdirSync(join(dir, "v64"));
    writeFileSync(join(dir, "v64", "a.webp"), "a");
    const p = artVersions(dir);
    assert.equal(p.apply, "build", "vite dev ไม่มีรหัส");
    const cfg = (p.config as () => { define: Record<string, string> })();
    const versions = JSON.parse(cfg.define.__UPCLASS_ART_V__!) as Record<string, string>;
    assert.deepEqual(Object.keys(versions), ["v64"]);
    const emitted: { type: string; fileName: string; source: string }[] = [];
    (p.generateBundle as (this: unknown) => void).call({ emitFile: (f: (typeof emitted)[number]) => emitted.push(f) });
    assert.deepEqual(emitted, [{ type: "asset", fileName: ART_VERSIONS_FILE, source: JSON.stringify(versions) }]);
    assert.equal(ART_VERSIONS_FILE, "art-versions.json", "ชื่อเดียวกับที่เซิร์ฟเวอร์อ่าน (packages/server/src/beta/http.ts)");
    assert.match(readFileSync(new URL("../../server/src/beta/http.ts", import.meta.url), "utf8"), /export const ART_VERSIONS_FILE = "art-versions\.json";/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
