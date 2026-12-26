// (G9.106 แชมป์) การ์ดจอสะดุดแล้วหัว รูปหน้า และชุดต้องไม่หาย: ภาพเตรียมไว้เก็บในหน่วยความจำเครื่อง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installSteadyCanvas, ON_GPU } from "../src/art/steady-canvas.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("G9.106 ผืน 2D ที่ไม่ได้บอกอะไรอยู่ในหน่วยความจำเครื่อง · ที่ขอการ์ดจอชัดเจนและผืนชนิดอื่นไม่เปลี่ยน", () => {
  const asked: unknown[][] = [];
  const proto = { getContext(this: unknown, ...a: unknown[]) { asked.push(a); return null; } };
  installSteadyCanvas(proto);
  installSteadyCanvas(proto);
  const cv = Object.create(proto) as { getContext(type: string, o?: object): unknown };
  cv.getContext("2d");
  cv.getContext("2d", { alpha: false });
  cv.getContext("2d", ON_GPU);
  cv.getContext("webgl2", { antialias: true });
  assert.deepEqual(asked, [
    ["2d", { willReadFrequently: true }],
    ["2d", { alpha: false, willReadFrequently: true }],
    ["2d", { willReadFrequently: false }],
    ["webgl2", { antialias: true }],
  ]);
});

test("G9.106 ติดตั้งก่อนทุกไฟล์ที่สร้างผืนผ้าใบ และผืนที่วาดตลอดขอการ์ดจอเอง", () => {
  for (const f of ["main.ts", "game-start.ts"]) assert.match(src(f).match(/^import .*$/m)![0], /steady-canvas\.ts/, f);
  assert.match(src("art/world/world.ts"), /this\.ctx = this\.canvas\.getContext\("2d", ON_GPU\)/);
  // ตัวอุ่นการ์ดจอวาดบนผืนชนิดเดียวกับโลก ไม่อย่างนั้นการ์ดจอไม่ได้เตรียมอะไร
  for (const f of ["art/gpu-warmup.ts", "art/skill-warmup.ts", "art/first-use-warm.ts"]) assert.match(src(f), /getContext\("2d", ON_GPU\)/, f);
});

test("G9.106 แผง HUD ที่วาดเฉพาะตอนค่าเปลี่ยน วาดใหม่ทั้งหมดเมื่อการ์ดจอกลับมา", () => {
  const hud = src("art/hud/art-hud.ts");
  assert.equal(hud.split('getContext("2d", ON_GPU)').length - 1, 3, "แผง ชั้นฐาน และแผนที่ย่อ");
  assert.match(hud, /canvas\.addEventListener\("contextrestored", \(\) => this\.graphicsRestored\(\)\);/);
  assert.match(hud, /for \(const p of \[this\.status, this\.shortcuts, this\.hotbar, this\.menu\]\) p\.forgetBase\(\);\n    this\.markAllDirty\(\);/);
});
