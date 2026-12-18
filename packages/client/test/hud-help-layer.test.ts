// G11.40 (แชมป์ ทีม E 17 ธ.ค. 2026): บรรทัดคำแนะนำปุ่มต้องอยู่ใต้แผงและเมนูของ HUD (เมนูชื่อในแชตเคยถูกทับที่ 1366 × 768)
// assets.ts อ่าน import.meta.env ตอนโหลด นำเข้าในเทสต์ node ไม่ได้ จึงอ่านกฎ CSS จากไฟล์ต้นฉบับ · ลำดับชั้นจริงตรวจใน e2e social ข้อ 15–16
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const hudSrc = readFileSync(new URL("../src/art/hud/assets.ts", import.meta.url), "utf8");
const chatSrc = readFileSync(new URL("../src/ui/chat-panel.ts", import.meta.url), "utf8");

/** กฎ CSS บรรทัดเดียวที่ขึ้นต้นด้วยตัวเลือกนี้ (มีบรรทัดเดียวพอดี) */
function rule(src: string, selector: string): string {
  const found = src.split(/\r?\n/).filter((l) => l.startsWith(`${selector}{`));
  assert.equal(found.length, 1, `กฎ ${selector}`);
  return found[0]!;
}
const zOf = (r: string): number | undefined => {
  const m = /(?:\{|;)z-index:(-?\d+)/.exec(r);
  return m ? Number(m[1]) : undefined;
};

test("คำแนะนำปุ่มอยู่ชั้นล่างสุดใน HUD (z-index ติดลบ) · HUD เป็นชั้นของตัวเอง คำแนะนำจึงยังอยู่เหนือภาพเกม", () => {
  const help = rule(hudSrc, ".ahud-help");
  assert.ok((zOf(help) ?? 0) < 0, help);
  assert.match(help, /position:absolute/);
  const hud = rule(hudSrc, ".ahud");
  assert.match(hud, /position:absolute/);
  assert.ok((zOf(hud) ?? 0) >= 1, "HUD ต้องตั้ง z-index เป็นชั้นของตัวเอง ไม่งั้นคำแนะนำติดลบจะหลุดไปอยู่ใต้ภาพเกม");
});

test("ที่วางแผง (.ahud-anchor) และกล่องแชตไม่ติดลบ จึงอยู่เหนือคำแนะนำ · เมนูชื่อแชตอยู่บนกล่องแชต", () => {
  assert.ok((zOf(rule(hudSrc, ".ahud-anchor")) ?? 0) >= 0);
  assert.ok((zOf(rule(chatSrc, ".chat-a")) ?? 0) >= 0);
  assert.ok((zOf(rule(chatSrc, ".chat-a-pop")) ?? 0) > 0);
});
