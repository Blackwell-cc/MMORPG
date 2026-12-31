// (G15.69) หน้าเลือกคลาสอยู่กลางจอ ไม่กินเกือบเต็มจอ และตัวหนังสือไม่เล็กเกินอ่าน
import assert from "node:assert/strict";
import { test } from "node:test";
import { CAREER_SHEET, careerSize } from "../src/logic/career-size.ts";

const share = (w: number, h: number) => {
  const { compact, zoom } = careerSize(w, h);
  return { compact, zoom, w: (CAREER_SHEET.w * zoom) / w, h: (CAREER_SHEET.h * zoom) / h };
};

test("จอคอมทั่วไป: หน้าเลือกคลาสสูงไม่เกิน 4 ใน 5 ของจอ และกว้างไม่เกิน 3 ใน 4 · จอ 1920 กว้างไม่เกิน 2 ใน 3", () => {
  for (const [w, h] of [[1920, 950], [1920, 1080], [1536, 730], [1366, 768], [1600, 900], [2560, 1300]] as const) {
    const s = share(w, h);
    assert.equal(s.compact, false, `${w}x${h}`);
    assert.ok(s.h <= 0.8 && s.w <= 0.75, `${w}x${h} กว้าง ${s.w.toFixed(2)} สูง ${s.h.toFixed(2)}`);
  }
  for (const h of [950, 1080]) assert.ok(share(1920, h).w <= 0.67 && share(1920, h).h <= 0.73, `1920x${h}`);
});

test("จอโน้ตบุ๊กเตี้ย: หยุดย่อที่ขนาดยังอ่านได้ และไม่ล้นจอ", () => {
  for (const [w, h] of [[1366, 650], [1280, 720], [1366, 625]] as const) {
    const s = share(w, h);
    assert.equal(s.compact, false);
    assert.ok(s.zoom >= 0.66 && s.h < 0.96 && s.w < 0.96, `${w}x${h} ย่อ ${s.zoom}`);
  }
});

test("มือถือและจอแคบ: ใช้แบบเรียงใหม่ ไม่ย่อ", () => {
  for (const [w, h] of [[393, 676], [844, 390], [1000, 700]] as const) assert.deepEqual(careerSize(w, h), { compact: true, zoom: 1 });
});
