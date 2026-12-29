// (G17.53 แชมป์ 29 ธ.ค. 2026) build ที่ใช้ไฟล์ภาพเดิมแทนการคัดลอก: ไบต์ตรง ลบ dist แล้วต้นฉบับอยู่ครบ
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { linkPublic } from "../vite.config.ts";

test("ภาพและเสียงใช้ไฟล์เดิม ไฟล์อื่นคัดลอก ไม่ทับไฟล์ที่ build สร้าง และลบ dist ไม่กระทบต้นฉบับ", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "link-public-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const pub = join(dir, "public"), out = join(dir, "dist");
  for (const d of ["art/town", "audio"]) mkdirSync(join(pub, d), { recursive: true });
  mkdirSync(out);
  writeFileSync(join(pub, "art/town/a.png"), "picture");
  writeFileSync(join(pub, "audio/b.mp3"), "sound");
  writeFileSync(join(pub, "page.html"), "page");
  writeFileSync(join(pub, "made.js"), "old");
  writeFileSync(join(out, "made.js"), "built");
  assert.deepEqual(linkPublic(pub, out), { linked: 2, copied: 1 });
  assert.equal(readFileSync(join(out, "art/town/a.png"), "utf8"), "picture");
  assert.equal(statSync(join(out, "art/town/a.png")).ino, statSync(join(pub, "art/town/a.png")).ino);
  assert.notEqual(statSync(join(out, "page.html")).ino, statSync(join(pub, "page.html")).ino);
  assert.equal(readFileSync(join(out, "made.js"), "utf8"), "built");
  rmSync(out, { recursive: true });
  assert.equal(readFileSync(join(pub, "art/town/a.png"), "utf8"), "picture");
  assert.equal(existsSync(join(pub, "audio/b.mp3")), true);
});
