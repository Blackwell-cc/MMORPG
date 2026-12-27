// (G17.42) รายการอัปเดตที่ผู้เล่นเห็น: รูปแบบถูก ไม่มีข้อมูลส่วนตัวหรือลิงก์ · จุดที่ต้องบอกก่อนปิดอัปเดต
import { test } from "node:test";
import assert from "node:assert/strict";
import { closingDue, closingText, newsProblems, UPDATE_NEWS, type UpdateNews } from "../src/update-news.ts";

test("UPDATE_NEWS จริงใช้ได้: เรียงล่าสุดก่อน id ไม่ซ้ำ ข้อความไทยสั้น ไม่มีลิงก์หรือรหัส", () => {
  assert.deepEqual(newsProblems(), []);
  assert.ok(UPDATE_NEWS.length >= 1);
});

test("ตัวตรวจจับรายการที่ผิด", () => {
  const ok: UpdateNews = { id: "2026-12-28-a", date: "2026-12-28", title: "หัวข้อ", items: ["ข้อหนึ่ง"] };
  const bad = (over: Partial<UpdateNews>) => newsProblems([{ ...ok, ...over }]).length > 0;
  assert.deepEqual(newsProblems([ok]), []);
  assert.ok(bad({ id: "มีไทย" }));
  assert.ok(bad({ date: "28/12/2026" }));
  assert.ok(bad({ items: [] }));
  assert.ok(bad({ items: Array.from({ length: 9 }, () => "ข้อ") }));
  assert.ok(bad({ items: ["ก".repeat(91)] }));
  assert.ok(bad({ items: ["English only"] }));
  assert.ok(bad({ items: ["เข้าที่ https://example.com"] }));
  assert.ok(bad({ items: ["ใช้รหัส UPC-ABCD"] }));
  assert.ok(newsProblems([ok, ok]).some((p) => p.includes("ซ้ำ")));
  assert.ok(newsProblems([{ ...ok, id: "old-one", date: "2026-12-01" }, ok]).some((p) => p.includes("เรียง")));
});

test("บอกในแชตตอนรู้ครั้งแรก แล้วที่ 5 และ 1 นาที จุดละครั้ง", () => {
  const run = (from: number) => {
    const out: number[] = [];
    let said: number | undefined;
    for (let left = from * 60_000; left > -5000; left -= 1000) {
      const due = closingDue(said, left);
      if (due !== undefined) out.push((said = due));
    }
    return out;
  };
  assert.deepEqual(run(10), [10, 5, 1]);
  assert.deepEqual(run(5), [5, 1]);
  assert.deepEqual(run(3), [3, 1]);
  assert.deepEqual(run(1), [1]);
  assert.equal(closingDue(10, 50_000), 1, "แท็บหลับข้าม 5 ไปแล้ว บอกจุดล่าสุดจุดเดียว");
  assert.equal(closingDue(undefined, 0), undefined);
  assert.match(closingText(5), /อีก 5 นาทีเกมจะปิดอัปเดตราว 1 นาที/);
});
