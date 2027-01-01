// (G3.18 แชมป์ 31 ธ.ค. 2026) ดึงเพื่อนที่ล้มขึ้น 5 วินาที: ส่วนของจอ
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { RescueFailReason } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { OwnPull, pullBar, pulledBy, rescueNews } from "../src/logic/rescue-pull.ts";
import { ReviveChoice } from "../src/logic/revive-choice.ts";

const read = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const PULL = DEATH.partyRescuePullMs;
const start = { requestId: "r", action: "assist", ok: true, phase: "start", targetId: "a", until: 9000 } as const;

test("แถบ: 5 → 1 วินาที เต็มเมื่อครบ ไม่เกินช่วงแม้นาฬิกาเพี้ยน", () => {
  assert.deepEqual(pullBar(10_000 + PULL, 10_000), { seconds: 5, fraction: 0 });
  assert.deepEqual(pullBar(12_500, 10_000), { seconds: 3, fraction: 0.5 });
  assert.deepEqual(pullBar(10_000, 11_000), { seconds: 1, fraction: 1 });
  assert.equal(pullBar(99_000, 10_000).seconds, 5);
  assert.equal(pulledBy({ hp: 0, rescueBy: "", rescueUntil: 0 }, 1), undefined);
  assert.equal(pulledBy({ hp: 5, rescueBy: "b", rescueUntil: 9 }, 1), undefined, "ลุกแล้ว");
  assert.equal(pulledBy({ hp: 0 }, 1), undefined, "เซิร์ฟเวอร์รุ่นเก่า");
  assert.equal(pulledBy({ hp: 0, rescueBy: "b", rescueUntil: 9 }, 1)!.helperId, "b");
});

test("คนชุบ: พักตั้งแต่กดจนได้ผล · ผลของคำขออื่นไม่เกี่ยว · ปุ่มยกเลิกไม่รับแตะซ้ำทันที", () => {
  const p = new OwnPull(), mine = () => true;
  assert.equal(p.active(0, true, mine), false);
  p.begin("r", "a", 1000);
  assert.deepEqual([p.canCancel(1300), p.canCancel(1700)], [false, true]);
  assert.equal(p.active(1100, true, () => false), true, "รอคำตอบแรก");
  p.onResult({ ...start, requestId: "old", ok: false }, 1100);
  p.onResult(start, 1200);
  assert.equal(p.until, 9000);
  assert.equal(p.active(6000, true, mine), true);
  p.onResult({ ...start, phase: "end" }, 6200);
  assert.equal(p.active(6201, true, mine), false);
});

test("คนชุบ: คำตอบหายหรือหลุด AUTO ต้องไม่ค้างพัก", () => {
  const p = new OwnPull();
  p.begin("r", "a", 0);
  assert.equal(p.active(2600, true, () => false), false, "ไม่มีคำตอบแรก");
  p.begin("r", "a", 0);
  p.onResult(start, 100);
  assert.equal(p.active(900, true, () => false), true, "สถานะห้องยังมาไม่ถึง");
  assert.equal(p.active(1200, true, () => false), false, "ห้องไม่ได้บอกว่าเราดึงอยู่แล้ว");
  p.begin("r", "a", 0);
  assert.equal(p.active(10, false, () => true), false, "หลุด");
});

test("ข้อความ: เริ่มดึงไม่แจ้ง · ทุกเหตุผลมีข้อความ · คนที่สองรู้ว่ามีคนช่วยอยู่", () => {
  assert.equal(rescueNews(start), undefined);
  assert.equal(rescueNews({ ...start, phase: "end" })!.tone, "good");
  const no = (reason: RescueFailReason, phase?: "end") => rescueNews({ requestId: "r", action: "assist", ok: false, reason, ...(phase ? { phase } : {}) })!.text;
  assert.equal(no("being-helped"), "มีคนกำลังช่วยอยู่");
  for (const r of ["moving", "acted", "cancelled", "out-of-range", "not-party", "helper-left", "target-left", "not-down"] as const) assert.ok(no(r, "end") && no(r));
});

test("หน้าต่างล้ม: เห็นชื่อคนช่วยและเวลา ปุ่มยังใช้ได้แม้เลย 30 วินาที · เลิกช่วยแล้วเลยเวลา = กำลังกลับเมือง", () => {
  const sent: unknown[] = [];
  const c = new ReviveChoice((m) => (sent.push(m), true), () => "x");
  const frame = (ms: number, helper?: { name: string; seconds: number; fraction: number }) =>
    c.frame({ self: { level: 6, downAt: 1000, upAt: 0, townAt: 1000 + DEATH.autoTownMs }, serverNow: 1000 + ms, now: ms, owned: 1, ...(helper ? { helper } : {}) });
  const v = frame(DEATH.autoTownMs + 2000, { name: "ลุงชัย", seconds: 3, fraction: 0.5 });
  assert.ok(v?.show && v.phase === "choose");
  assert.deepEqual([v.helper, v.seconds, v.fraction], ["ลุงชัย", 3, 0.5]);
  assert.equal(c.choose("here", 1), true);
  assert.deepEqual(frame(DEATH.autoTownMs + 2100), { show: true, phase: "leaving", mode: "town" });
});

test("สาย: AUTO พักก่อนเก็บของและตี ไม่เรียก stop · E ไม่ทำอะไรระหว่างดึง · ชื่อผู้เล่นไม่เข้า innerHTML", () => {
  const auto = read("scenes/auto-control.ts"), scene = read("scenes/FieldScene.ts"), card = read("ui/field-revive-card.ts");
  const rest = auto.slice(auto.indexOf("const helping ="), auto.indexOf("const touched ="));
  assert.match(rest, /if \(helping\) \{[\s\S]*?return;\n    \}/);
  assert.doesNotMatch(rest, /this\.(stop|finish)\(/);
  assert.match(scene, /private pressQuestKey[\s\S]{0,400}if \(this\.helping\(now\)\) return;/);
  assert.match(scene, /!this\.helping\(now\)\) this\.steerFollow/);
  assert.match(card, /replaceChildren\(`\$\{view\.helper\} กำลังช่วยคุณ `/);
});
