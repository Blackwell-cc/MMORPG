// ตัววาดท่าพุ่ง V82 ในเกมยังเป็นไฟล์ของ Codex ไบต์ตรง และเจ้าของอนุมัติแล้ว (ลูกทีม ง รอบ 11)
// SOURCE.json เขียนโดย tools/sync-visual-v82.mjs · manifest ของ Codex ยังเป็น proposal จึงต้องมี approval.by = "owner"
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { DASH } from "@upclass/shared/data/dash.ts";
import { durationS, paintDash } from "../src/art/world/codex/dash-v82/paint-dash.mjs";

const DIR = new URL("../src/art/world/codex/dash-v82/", import.meta.url);
const source = JSON.parse(readFileSync(new URL("SOURCE.json", DIR), "utf8"));
const manifest = JSON.parse(readFileSync(new URL("manifest.json", DIR), "utf8"));

test("ไฟล์ในเกมตรงกับที่คัดจาก Codex ทุกไบต์ (sha256 ใน SOURCE.json)", () => {
  assert.equal(source.set, "dash-v82");
  assert.equal(source.source.branch, "codex/visual-team-v71");
  assert.match(source.source.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(source.files.map((f: { path: string }) => f.path).sort(), ["manifest.json", "paint-dash.mjs"]);
  for (const f of source.files as Array<{ path: string; bytes: number; sha256: string }>) {
    const buf = readFileSync(new URL(f.path, DIR));
    assert.equal(buf.length, f.bytes, f.path);
    assert.equal(createHash("sha256").update(buf).digest("hex"), f.sha256, f.path);
  }
});

test("manifest ยังเป็น proposal ได้เฉพาะเมื่อบันทึกว่าเจ้าของอนุมัติ พร้อมข้อความของเจ้าของ", () => {
  assert.equal(source.manifestStatus, manifest.status);
  if (manifest.status !== "approved") {
    assert.equal(manifest.status, "proposal");
    assert.equal(source.approval?.by, "owner");
    assert.match(source.approval.note, /อยากให้พัฒนาให้ตรงกับ Codex เลย/);
  }
});

test("สัญญาเรียกใช้ตรงกับที่เกมใช้: paintDash · พิกเซลโลก · หลังพื้นก่อนตัว · ไม่มีจุดโจมตี · เวลารวมเท่า manifest", () => {
  assert.equal(typeof paintDash, "function");
  assert.equal(manifest.renderer, "paintDash");
  assert.equal(manifest.coordinateSpace, "world pixels");
  assert.equal(manifest.layer, "after ground, behind actor");
  assert.equal(manifest.hit, false);
  assert.equal(durationS, manifest.durationS);
  // ช่วงเคลื่อนที่ของเกม (moveS) ต้องสั้นกว่าเวลารวม ไม่งั้นตัววาดใช้ครึ่งหนึ่งแทน (handoff: เปลี่ยนระยะเวลาต้องทวนช่วงจาง)
  assert.ok(DASH.durationMs / 1000 < durationS);
  assert.equal(manifest.preview.moveS, DASH.durationMs / 1000, "ระยะเวลาพุ่งเปลี่ยนจากที่ Codex ตรวจ: ทวนช่วงจางกับ Codex ก่อน");
});
