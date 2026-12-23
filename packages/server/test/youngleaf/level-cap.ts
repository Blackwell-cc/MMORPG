// (G18.71 แชมป์ ทีม H 23 ธ.ค. 2026) เช็กเลเวลของแมพที่เลเวลมอนเกินเพดาน ให้ตามเพดานจริง MAX_LEVEL
// เดิมเพดานขึ้นกับแมพที่เปิด (หอคอย 27 ค่ายกระโจม 32 กังหัน 37 รากอำพัน 42) ตั้งแต่ 21 ธ.ค. ทุกคนตันที่ MAX_LEVEL
// ตัวเลขเดิมของ Codex อยู่ครบในไฟล์ทดสอบ: เช็กตามเดิมเมื่อเพดานสูงถึงเลเวลนั้น จึงกลับมาทำงานเองเมื่อยกเพดาน
// (ต้องเติมตาราง EXP_TO_NEXT เกินเลเวล 20 ด้วย ไม่อย่างนั้นข้อเดิมจะตกและบอกว่าตารางขาด)
// เพดานต่ำกว่า: ต้องหยุดที่เพดานตาม rules/progression.ts · เลเวลที่เกินเพดานอยู่แล้วคงเดิม ไม่ลด · EXP เป็น 0
import assert from "node:assert/strict";
import { MAX_LEVEL } from "@upclass/shared/data/progression.ts";
import { applyExpGain, type LevelResult } from "@upclass/shared/rules/progression.ts";

/** หยุดที่เพดาน: เลเวล = เพดาน (หรือเลเวลเดิมถ้าเกินเพดานอยู่แล้ว) · EXP 0 · ไม่ต้องเก็บต่อ */
export function expectStopsAtCap(r: Pick<LevelResult, "level" | "exp" | "expToNext">, start: number): void {
  assert.equal(r.level, Math.max(MAX_LEVEL, start));
  assert.equal(r.exp, 0);
  assert.equal(r.expToNext, 0);
}

/** เส้น EXP เดิม: ได้ gain จากเลเวล start (EXP 0) แล้วถึง level · เพดานต่ำกว่า level = หยุดที่เพดาน */
export function expectLevelAfterGain(start: number, gain: number, level: number): void {
  const r = applyExpGain(start, 0, gain);
  if (MAX_LEVEL >= level) {
    assert.equal(r.level, level);
    return;
  }
  expectStopsAtCap(r, start);
  assert.equal(r.levelsGained, Math.max(0, MAX_LEVEL - start));
}

/** เพดานเดิมของแมพบนสุด (EXP เกินพอ) · เช็กตามเดิมเมื่อเพดานเท่าค่านั้นพอดี · ต่ำกว่า = หยุดที่เพดาน
 *  · สูงกว่า = เพดานตามแมพไม่มีแล้ว ข้ามไป (เส้น EXP เช็กใน expectLevelAfterGain) */
export function expectOldMapCap(start: number, gain: number, cap: number): void {
  const r = applyExpGain(start, 0, gain);
  if (MAX_LEVEL === cap) assert.equal(r.level, cap);
  else if (MAX_LEVEL < cap) expectStopsAtCap(r, start);
}

/** เลเวลที่ห้องจริงควรได้หลังฆ่ามอนตัวแรก: เดิมขึ้นจาก start ไป level · เพดานต่ำกว่า = คงเลเวลเดิม (หรือเพดาน) */
export function levelAfterKill(start: number, level: number): number {
  return MAX_LEVEL >= level ? level : Math.max(MAX_LEVEL, start);
}

/** ห้องจริงอยู่ที่เพดานหรือยัง (ต้องเช็ก EXP 0 ด้วย) */
export function capBelow(level: number): boolean {
  return MAX_LEVEL < level;
}
