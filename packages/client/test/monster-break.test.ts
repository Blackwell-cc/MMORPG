// (แชมป์ G6.23/G6.10) ภาพโล่แตก/สตันของมอนเดินตามสถานะห้อง: แตกเล่นครั้งเดียว กลับเข้าฉากไม่ระเบิดซ้ำ โควตาระเบิดพร้อมกัน
import { test } from "node:test";
import assert from "node:assert/strict";
import { BURST_CAP, claimBurst, stunTitle } from "../src/art/world/monster-break.ts";
import { SlimeView } from "../src/art/world/slime.ts";
import { WARRIOR_HEIGHT_DEMO, YoungleafView } from "../src/art/world/youngleaf-view.ts";
import { BURST_DONE_S, YOUNGLEAF_LOOKS } from "../src/art/world/youngleaf-look.ts";

test("claimBurst: ระเบิดพร้อมกันได้ไม่เกิน BURST_CAP ตัว แล้วคืนโควตาเมื่อจบช่วงระเบิด", () => {
  const t = 5_000_000;
  for (let i = 0; i < BURST_CAP; i++) assert.equal(claimBurst(`cap-${i}`, t), true);
  assert.equal(claimBurst("cap-extra", t + 10), false);
  assert.equal(claimBurst("cap-0", t + 20), true, "ตัวที่จองอยู่แล้วจองซ้ำได้");
  assert.equal(claimBurst("cap-late", t + 1200), true, "เลย 1.1 วินาที โควตาว่าง");
});

test("SlimeView: HitEvent โล่แตกเล่นช่วงระเบิดตั้งแต่ต้น · เข้าฉากกลางสตันเริ่มที่ช่วงดาววน", () => {
  const now = 9_000;
  const broke = new SlimeView("break-a", "slime.leaf");
  broke.setHp(30, 60);
  broke.serverHit(now, { broke: true, stunLeftMs: 1150 });
  const a = broke.stunLook(now + 0.2);
  assert.ok(a, "สตันหลังแตก");
  assert.ok(a.age < BURST_DONE_S, "เห็นช่วงระเบิด");

  const late = new SlimeView("break-b", "slime.leaf");
  late.setHp(30, 60);
  late.setMode("stunned", now);
  late.setStun(600, now);
  late.tick(now);
  const b = late.stunLook(now + 0.05);
  assert.ok(b, "สตันจากสถานะห้อง");
  assert.ok(b.age >= BURST_DONE_S, "ไม่ระเบิดซ้ำตอนกลับเข้าฉาก");
  assert.ok(b.leftMs > 400 && b.leftMs <= 600);
  assert.ok(Math.abs(b.duration - b.age - b.leftMs / 1000) < 1e-9, "ดาววนจางตรงเวลาหมดสตันจริง ไม่หายก่อน");

  late.setStun(0, now + 0.7);
  late.setMode("chase", now + 0.7);
  late.tick(now + 0.7);
  assert.equal(late.stunLook(now + 0.7), undefined, "หมดสตันตามห้อง");
});

test("SlimeView: โล่จากห้อง · ป้ายสตันแสดงโบนัสและเวลาที่เหลือ", () => {
  const v = new SlimeView("shield-a", "crab.pebble");
  v.setShield(70, 110);
  assert.equal(v.shield, 70);
  assert.equal(v.shieldMax, 110);
  v.setShield(-5, 110);
  assert.equal(v.shield, 0);
  assert.equal(v.bonusPct, 24);
  v.level = 5;
  assert.equal(v.bonusPct, 23);
  assert.equal(stunTitle(24, 840), "+24%  ·  0.8 วิ");
});

test("YoungleafView: ขนาดเทียบ Warrior V99g ที่วัดในเกม (448 px โครง = 102 หน่วยเดโม = 125.6 พิกเซลโลก)", () => {
  assert.ok(Math.abs(WARRIOR_HEIGHT_DEMO - 102.144) < 1e-6);
  const crab = new YoungleafView("crab-x", "crab.pebble", YOUNGLEAF_LOOKS["pebble-crab"]);
  assert.ok(Math.abs(crab.bodyHeight() - WARRIOR_HEIGHT_DEMO * YOUNGLEAF_LOOKS["pebble-crab"].heightVsWarrior) < 1e-9);
  assert.ok(crab.barOffset() > crab.bodyHeight() * 0.9, "หลอด HP อยู่เหนือหัว");
  assert.equal(crab.burst, true, "ไม่ใช้ภาพสไลม์แตกตัวของ world.ts");
});
