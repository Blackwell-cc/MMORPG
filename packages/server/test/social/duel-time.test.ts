// (G11.98 G11.49 แชมป์ 31 ธ.ค. 2026) กันประลองจบไวหรือไม่จบอีก: คู่ซ้อมอัตโนมัติ ชุดตามเลเวล (ตารางเต็ม: tools/duel-time.mts)
import { test } from "node:test";
import assert from "node:assert/strict";
import { duel, heroAt, JOBS, median } from "./duel-sim.ts";

test("every class pair fights 10 s or more, the median is 15 to 30 s and nobody runs out of time", () => {
  for (const level of [10, 30, 50]) {
    const jobs = JOBS.filter((j) => j !== "novice" || level === 10), times: number[] = [];
    // (G4.60) วัดสามรอบสุ่ม: ค่ากลางของรอบเดียวแกว่งราวครึ่งวินาที
    for (const seed of [1, 2, 3]) jobs.forEach((a, i) => jobs.slice(i).forEach((b) => {
      const build = i % 2 ? "focus" : "spread", r = duel(heroAt(a, level, build), heroAt(b, level, build), seed);
      assert.equal(r.by, "ko", `${a}-${b} Lv ${level}`);
      assert.ok(r.seconds >= 10, `${a}-${b} Lv ${level}: ${r.seconds} s`);
      times.push(r.seconds);
    }));
    const mid = median(times);
    assert.ok(mid >= 15 && mid <= 30, `Lv ${level}: ${mid} s`);
  }
});
