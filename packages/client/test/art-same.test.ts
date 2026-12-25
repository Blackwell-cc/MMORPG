// (G9.101 แชมป์ ทีม E · หัวหน้าสั่ง 25 ธ.ค. 2026) ภาพที่ไบต์เหมือนกันในหลายโฟลเดอร์ของ public/art: ที่อยู่เดียวต่อเนื้อหาเดียว คิดตอน build
// วัด route5 ของ G: ของประกอบ 10 ชิ้น (rock bush fern log daisy stump iris prop-shadow copper well) ไบต์เดียวกันใน v64 (ทุ่งแรก) และ v69 (เมือง)
// ดาวน์โหลดสองครั้ง · ตอนนี้ทุ่งแรกขอที่อยู่ของเมือง (ได้จากแคช) · ไฟล์ภาพไม่ย้าย ไม่แก้ manifest ไม่เปลี่ยน vite dev ที่อยู่เดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ART_SAME, versionedArt } from "../src/art/world/art-version.ts";
import { artSameFiles, artVersions } from "../vite.config.ts";

const PUBLIC_ART = fileURLToPath(new URL("../public/art", import.meta.url));

function tree(files: Record<string, string | Buffer>): string {
  const dir = mkdtempSync(join(tmpdir(), "upclass-art-same-"));
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(join(dir, p, ".."), { recursive: true });
    writeFileSync(join(dir, p), body);
  }
  return dir;
}

test("G9.101 build: pictures with the same bytes in different folders get one address (the last path by name); a single different byte, other file types and loose files under art/ are not joined", () => {
  const pic = Buffer.from("PNG-same-bytes-0123456789");
  const other = Buffer.from(pic);
  other[other.length - 1] = 0x21; // ขนาดเท่ากัน ไบต์สุดท้ายต่าง
  const dir = tree({
    "a/x.png": pic,
    "b/x.png": pic,
    "c/sub/y.webp": pic,
    "d/z.png": other,
    "e/data.json": pic,
    "loose.png": pic,
  });
  try {
    assert.deepEqual(artSameFiles(join(dir, "missing")), {});
    assert.deepEqual(artSameFiles(dir), { "a/x.png": "c/sub/y.webp", "b/x.png": "c/sub/y.webp" }, "ทางที่เรียงชื่อท้ายสุดของกลุ่ม");
    // เนื้อหาของทางที่รวมไว้เปลี่ยน (แม้ไบต์เดียว): build ถัดไปไม่รวมแล้ว
    writeFileSync(join(dir, "b/x.png"), other);
    assert.deepEqual(artSameFiles(dir), { "a/x.png": "c/sub/y.webp", "b/x.png": "d/z.png" }, "b ไบต์เท่ากับ d แล้ว ไม่เท่ากับ a/c");
    writeFileSync(join(dir, "c/sub/y.webp"), "changed");
    assert.deepEqual(artSameFiles(dir), { "b/x.png": "d/z.png" }, "ทางเดียวของกลุ่มเปลี่ยน = a ไม่มีคู่แล้ว");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("G9.101 the real art folder: every joined address has exactly the same bytes as the one it is joined to, exists, and is not joined further", () => {
  const same = artSameFiles(PUBLIC_ART);
  assert.ok(Object.keys(same).length > 0);
  for (const [p, keep] of Object.entries(same)) {
    assert.ok(existsSync(join(PUBLIC_ART, p)) && existsSync(join(PUBLIC_ART, keep)), p);
    assert.ok(readFileSync(join(PUBLIC_ART, p)).equals(readFileSync(join(PUBLIC_ART, keep))), `เนื้อหาต่างกัน: ${p} กับ ${keep}`);
    assert.equal(same[keep], undefined, `ไม่ต่อทอด: ${keep}`);
    assert.ok(p.includes("/") && keep.includes("/"), "เฉพาะไฟล์ในโฟลเดอร์ (มีรุ่นของโฟลเดอร์)");
  }
  // ทุ่งแรก (v64) ใช้ที่อยู่ของเมือง (v69) · เมืองคงที่อยู่เดิม
  for (const name of ["rock", "bush", "fern", "log", "daisy", "stump", "iris", "prop-shadow", "copper", "well"]) {
    assert.equal(same[`v64/${name}.png`], `v69/${name}.png`, name);
    assert.equal(same[`v69/${name}.png`], undefined, `เมืองคง v69/${name}.png`);
  }
});

test("G9.101 versionedArt sends a joined picture to its one address with that folder's version; others, and anything without a build, keep their address", () => {
  const V = { v64: "aaaa11112222", v69: "bbbb33334444", "six-fields": "cccc55556666" };
  const S = { "v64/rock.png": "v69/rock.png", "six-fields/rock.png": "v69/rock.png" };
  assert.equal(versionedArt("/art/v64/rock.png", V, S), "/art/v69/rock.png?v=bbbb33334444", "รหัสของโฟลเดอร์ของที่อยู่เดียว (เซิร์ฟเวอร์ให้เก็บถาวร)");
  assert.equal(versionedArt("/art/six-fields/rock.png", V, S), "/art/v69/rock.png?v=bbbb33334444");
  assert.equal(versionedArt("/art/v69/rock.png", V, S), "/art/v69/rock.png?v=bbbb33334444", "ทางเดียวเองไม่เปลี่ยน");
  assert.equal(versionedArt("http://localhost:2667/art/v64/rock.png", V, S), "http://localhost:2667/art/v69/rock.png?v=bbbb33334444");
  assert.equal(versionedArt("/art/hollowwood/../v64/rock.png", V, S), "/art/v69/rock.png?v=bbbb33334444", "ทาง ../ ทำให้เรียบก่อน");
  assert.equal(versionedArt("/art/v64/oak.png", V, S), "/art/v64/oak.png?v=aaaa11112222", "ไม่ซ้ำ = ที่อยู่ของตัวเอง");
  assert.equal(versionedArt("/art/v64/rock.png?v=old", V, S), "/art/v64/rock.png?v=old", "มีคำถามอยู่แล้ว");
  // ไม่ได้ build (vite dev, เทสต์ node): ไม่มีรหัส ไม่มีการรวม = ที่อยู่เดิมทุกตัวอักษร
  assert.equal(versionedArt("/art/v64/rock.png", {}, S), "/art/v64/rock.png");
  assert.deepEqual(ART_SAME, {});
  assert.equal(versionedArt("/art/v64/rock.png"), "/art/v64/rock.png");
});

test("G9.101 build plugin: the game page gets the joins as __UPCLASS_ART_SAME__ next to the versions, computed from the same folder; only on build", () => {
  const dir = tree({ "v64/a.png": "same", "v69/a.png": "same", "v69/b.png": "other" });
  try {
    const p = artVersions(dir);
    assert.equal(p.apply, "build", "vite dev ไม่รวม (ที่อยู่เดิม)");
    const cfg = (p.config as () => { define: Record<string, string> })();
    assert.deepEqual(JSON.parse(cfg.define.__UPCLASS_ART_SAME__!), { "v64/a.png": "v69/a.png" });
    assert.deepEqual(p.same(), { "v64/a.png": "v69/a.png" }, "ชุดเดียวกันให้รายชื่อไฟล์ของเมือง");
    assert.deepEqual(Object.keys(JSON.parse(cfg.define.__UPCLASS_ART_V__!) as object).sort(), ["v64", "v69"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("G9.101 the build's town list uses the joined addresses exactly as the game asks for them", async () => {
  const { townEntry } = await import("../vite.config.ts");
  const versions = { v64: "dddd11112222", v69: "aaaa11112222", v71: "bbbb11112222", v81: "cccc11112222" };
  const same = artSameFiles(PUBLIC_ART);
  const { groups, list } = await townEntry(versions, undefined, same);
  assert.equal(new Set(list).size, list.length, "ไม่ซ้ำ");
  for (const url of [...groups.view, ...groups.band, ...groups.rest]) {
    const path = url.split("?")[0]!;
    assert.equal(url, versionedArt(path, versions, same), `ที่อยู่ภาพแมพไม่ตรงกับที่หน้าเกมขอ: ${url}`);
  }
  for (const name of ["rock", "bush", "fern", "copper", "well"]) {
    assert.ok(list.includes(`/art/v69/${name}.png?v=${versions.v69}`), `เมืองโหลดที่อยู่เดียวของ ${name}`);
  }
});
