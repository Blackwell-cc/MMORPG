// ตัววาดแสงจุดคลิกเดิน V96.4 ในเกมยังเป็นไฟล์ของ Codex ไบต์ตรง และเจ้าของอนุมัติแล้ว (ลูกทีม ง 14 ธ.ค.)
// SOURCE.json เขียนโดย tools/sync-visual-v96.mjs · manifest ของ Codex ยังเป็น proposal จึงต้องมี approval.by = "owner"
// แก้ตัววาดด้วยมือแม้ตัวอักษรเดียว sha256 (LF) จะไม่ตรง manifest ของ Codex แล้วการทดสอบนี้ไม่ผ่าน
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { durationS, paintWalkMarker, touchS } from "../src/art/world/codex/walk-marker-v96/paint-walk-marker.mjs";
import { WALK_MARKER } from "../src/logic/walk-marker.ts";

const DIR = new URL("../src/art/world/codex/walk-marker-v96/", import.meta.url);
const source = JSON.parse(readFileSync(new URL("SOURCE.json", DIR), "utf8"));
const manifest = JSON.parse(readFileSync(new URL("manifest.json", DIR), "utf8"));
const sha256 = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");

test("ตัววาดในเกม: sha256 แบบ UTF-8 ท้ายบรรทัด LF ตรงกับ manifest ของ Codex (แก้มือไม่ได้)", () => {
  assert.equal(manifest.file, "paint-walk-marker.mjs");
  assert.equal(manifest.hashEncoding, "UTF-8 with LF");
  const raw = readFileSync(new URL(manifest.file, DIR));
  const lf = Buffer.from(raw.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
  assert.equal(sha256(lf), manifest.sha256);
  assert.equal(manifest.sha256, "ad89bd0d88f43a6db70cf05bf40aad078694fbe20308f6ec2100582ac18289c8", "manifest เปลี่ยน: คัดใหม่ด้วย tools/sync-visual-v96.mjs");
});

test("ไฟล์ในเกมตรงกับที่คัดจาก Codex ทุกไบต์ (sha256 ใน SOURCE.json)", () => {
  assert.equal(source.set, "walk-marker-v96");
  assert.equal(source.source.branch, "codex/walk-marker-v96");
  assert.match(source.source.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(source.files.map((f: { path: string }) => f.path).sort(), ["manifest.json", "paint-walk-marker.mjs"]);
  for (const f of source.files as Array<{ path: string; bytes: number; sha256: string }>) {
    const buf = readFileSync(new URL(f.path, DIR));
    assert.equal(buf.length, f.bytes, f.path);
    assert.equal(sha256(buf), f.sha256, f.path);
  }
});

test("manifest ยังเป็น proposal ได้เฉพาะเมื่อบันทึกว่าเจ้าของอนุมัติ พร้อมข้อความ", () => {
  assert.equal(source.manifestStatus, manifest.status);
  if (manifest.status !== "approved") {
    assert.equal(manifest.status, "proposal");
    assert.equal(source.approval?.by, "owner");
    assert.match(source.approval.note, /14 ธ\.ค\. 2026 เจ้าของ/);
  }
});

test("สัญญาเรียกใช้ตรงกับที่เกมใช้: เวลา ขอบวาด ผลสี่แบบ", () => {
  assert.equal(typeof paintWalkMarker, "function");
  assert.equal(manifest.entry, "paintWalkMarker(ctx, t, {x, y, result}, calm)");
  assert.equal(manifest.units, "world pixels, seconds elapsed from the event");
  assert.deepEqual(Object.keys(manifest.results), ["direct", "adjusted", "no-route", "blocked"]);
  assert.equal(durationS, manifest.durationS);
  assert.equal(touchS, manifest.timing.touchS);
  assert.equal(manifest.timing.endS, durationS);
  // เกมใช้ค่าจากตัววาดและ manifest ตรง ๆ: เวลาและขอบวาดที่ใช้ตัดนอกกล้อง
  assert.equal(WALK_MARKER.durationS, durationS);
  assert.deepEqual([...WALK_MARKER.bounds], manifest.bounds);
});

function fakeCtx() {
  let calls = 0;
  let depth = 0;
  let maxDepth = 0;
  const target: Record<string, unknown> = { globalAlpha: 1 };
  const ctx = new Proxy(target, {
    get(t, k) {
      if (k in t) return t[k as string];
      return (..._args: unknown[]) => {
        calls++;
        if (k === "save") maxDepth = Math.max(maxDepth, ++depth);
        if (k === "restore") depth--;
        return k === "createRadialGradient" || k === "createLinearGradient" ? { addColorStop() {} } : undefined;
      };
    },
    set(t, k, v) {
      t[k as string] = v;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls: () => calls, depth: () => depth, maxDepth: () => maxDepth };
}

test("ตัววาด: วาดทุกผลในช่วงเวลา · save/restore ครบคู่ · นอกเวลาหรือพิกัดเสียไม่วาด · calm วาดน้อยกว่า", () => {
  for (const result of ["direct", "adjusted", "no-route", "blocked"] as const) {
    for (const t of [0.05, touchS, 0.3, durationS - 0.01]) {
      for (const calm of [false, true]) {
        const f = fakeCtx();
        paintWalkMarker(f.ctx, t, { x: 100, y: 200, result }, calm);
        assert.ok(f.calls() > 2, `${result} t=${t} calm=${calm}`);
        assert.equal(f.depth(), 0, `${result} t=${t}: save/restore ไม่ครบคู่`);
      }
    }
    for (const t of [-0.01, durationS, 1]) {
      const f = fakeCtx();
      paintWalkMarker(f.ctx, t, { x: 100, y: 200, result });
      assert.equal(f.calls(), 0, `${result} t=${t} ต้องไม่วาด`);
    }
    const nan = fakeCtx();
    paintWalkMarker(nan.ctx, 0.2, { x: Number.NaN, y: 0, result });
    assert.equal(nan.calls(), 0);
  }
  const busy = fakeCtx();
  paintWalkMarker(busy.ctx, 0.1, { x: 0, y: 0, result: "direct" });
  const calm = fakeCtx();
  paintWalkMarker(calm.ctx, 0.1, { x: 0, y: 0, result: "direct" }, true);
  assert.ok(calm.calls() < busy.calls(), `calm ${calm.calls()} ปกติ ${busy.calls()}`);
});
