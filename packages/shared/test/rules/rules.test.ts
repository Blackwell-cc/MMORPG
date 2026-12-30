import {HOLLOWWOOD_OPEN} from "../../src/data/west-access.ts";
// ทดสอบกติกาที่ใช้ร่วมกันทั้งสองฝั่ง · เจ้าของไฟล์: ลูกทีม ก
import { test } from "node:test";
import assert from "node:assert/strict";
import { isInArea, normalizeAngle } from "../../src/rules/geometry.ts";
import {
  nextComboIndex,
  pickLockTarget,
  pickNearestInReach,
  rollDrops,
  rollPlayerDamage,
  skillReach,
  splitExpByDamage,
  topDamagePlayer,
} from "../../src/rules/combat.ts";
import { WARRIOR_SKILL1 } from "../../src/data/warrior.ts";
import { applyExpGain } from "../../src/rules/progression.ts";
import { createRng, randomInt } from "../../src/rules/random.ts";
import { EXP_TO_NEXT, MAX_LEVEL, expAfterLevelGap } from "../../src/data/progression.ts";

test("วงกลม: แตะขอบด้วยรัศมีตัวนับว่าโดน ออกนอกวงไม่โดน", () => {
  const area = { shape: "circle", x: 0, y: 0, radius: 100 } as const;
  assert.equal(isInArea(area, 100, 0), true);
  assert.equal(isInArea(area, 115, 0, 16), true);
  assert.equal(isInArea(area, 117, 0, 16), false);
});

test("พัด: โดนเฉพาะทางที่หันไป ความกว้างทั้งพัดคือ spread", () => {
  const area = { shape: "cone", x: 0, y: 0, radius: 150, angle: 0, spread: Math.PI / 2 } as const;
  assert.equal(isInArea(area, 100, 0), true, "ตรงหน้า");
  assert.equal(isInArea(area, 100, 90), true, "เฉียง 42 องศา ในพัด ±45");
  assert.equal(isInArea(area, 100, 110), false, "เฉียง 48 องศา นอกพัด");
  assert.equal(isInArea(area, 100, 110, 20), true, "รัศมีตัวแตะขอบพัด");
  assert.equal(isInArea(area, -100, 0), false, "ข้างหลัง");
  assert.equal(isInArea(area, 160, 0), false, "ไกลเกิน");
  assert.ok(Math.abs(normalizeAngle(3 * Math.PI) - Math.PI) < 1e-9);
});

test("สี่เหลี่ยม: ยื่นไปทางมุมที่กำหนด", () => {
  const area = { shape: "rect", x: 0, y: 0, angle: Math.PI / 2, length: 200, width: 40 } as const;
  assert.equal(isInArea(area, 0, 150), true);
  assert.equal(isInArea(area, 30, 150), false);
  assert.equal(isInArea(area, 0, -10), false);
});

test("ตีปกติล็อกมอนที่ใกล้เมาส์ที่สุดในระยะ และเชื่อเป้าที่เครื่องผู้เล่นเสนอถ้าอยู่ในระยะเผื่อ", () => {
  const me = { x: 0, y: 0 };
  const mobs = [
    { id: "near-me", x: 50, y: 0, hp: 10 },
    { id: "near-aim", x: 120, y: 40, hp: 10 },
    { id: "dead", x: 130, y: 40, hp: 0 },
    { id: "far", x: 400, y: 0, hp: 10 },
  ];
  assert.equal(pickLockTarget(me, { x: 130, y: 40 }, mobs, 165)?.id, "near-aim");
  assert.equal(pickLockTarget(me, { x: 400, y: 0 }, mobs, 165)?.id, "near-aim", "ตัวไกลเกินระยะไม่ถูกเลือก");
  assert.equal(pickLockTarget(me, { x: 0, y: 0 }, mobs, 165, "near-aim")?.id, "near-aim", "เป้าที่เสนอ");
  assert.equal(pickLockTarget(me, { x: 0, y: 0 }, [{ id: "edge", x: 180, y: 0, hp: 5 }], 165, "edge", 24)?.id, "edge");
  assert.equal(pickLockTarget(me, { x: 0, y: 0 }, [{ id: "edge", x: 180, y: 0, hp: 5 }], 165)?.id, undefined);
  assert.equal(pickLockTarget(me, { x: 0, y: 0 }, [], 165), undefined);
});

test("สกิลล็อกตัวที่ใกล้ตัวที่สุด ไม่ใช่ตัวที่ใกล้เมาส์ (เจ้าของสั่ง 14 ธ.ค.) · ลูกทีม ง", () => {
  const me = { x: 0, y: 0 };
  const mobs = [
    { id: "near-mouse", x: -250, y: 0, hp: 10 }, // ตีปกติเล็งเมาส์ที่ (−260, 0) จะได้ตัวนี้
    { id: "near-me", x: 90, y: 0, hp: 10 },
    { id: "far", x: 500, y: 0, hp: 10 },
  ];
  assert.equal(pickLockTarget(me, { x: -260, y: 0 }, mobs, 320)?.id, "near-mouse", "ตีปกติ: ใกล้เมาส์");
  assert.equal(pickNearestInReach(me, mobs, 320)?.id, "near-me", "สกิล: ใกล้ตัว ไม่สนเมาส์");
  assert.equal(skillReach(WARRIOR_SKILL1), 320, "ระยะเลือกเป้า = ระยะดาบกวาดในตาราง");
});

test("สกิลล็อกตัวใกล้สุด: ห่างเท่ากันเลือกรหัสน้อยกว่า ลำดับในรายการไม่มีผล", () => {
  const me = { x: 100, y: 100 };
  const a = { id: "slime-2", x: 160, y: 180, hp: 5 }; // ห่าง 100
  const b = { id: "slime-7", x: 40, y: 20, hp: 5 }; // ห่าง 100
  assert.equal(pickNearestInReach(me, [a, b], 320)?.id, "slime-2");
  assert.equal(pickNearestInReach(me, [b, a], 320)?.id, "slime-2");
});

test("สกิลล็อกตัวใกล้สุด: ไม่มีตัวในระยะ = ไม่มีเป้า (ฟันไปทางเมาส์) · ตัวที่ตายข้ามไป", () => {
  const me = { x: 0, y: 0 };
  assert.equal(pickNearestInReach(me, [{ id: "out", x: 321, y: 0, hp: 9 }], 320), undefined, "เกินระยะ 1 px");
  assert.equal(pickNearestInReach(me, [{ id: "edge", x: 320, y: 0, hp: 9 }], 320)?.id, "edge", "พอดีระยะ");
  assert.equal(pickNearestInReach(me, [], 320), undefined);
  const mobs = [
    { id: "dead", x: 30, y: 0, hp: 0 },
    { id: "alive", x: 200, y: 0, hp: 1 },
  ];
  assert.equal(pickNearestInReach(me, mobs, 320)?.id, "alive", "ตัวที่ตายแล้ว (hp 0) ไม่ถูกเลือกแม้ใกล้กว่า");
  assert.equal(pickNearestInReach(me, [mobs[0]!], 320), undefined);
});

test("สกิลล็อกตัวใกล้สุด: เป้าที่เครื่องผู้เล่นเสนอ ใช้ได้เมื่อยังมีชีวิตและห่างไม่เกินระยะ + ระยะเผื่อ", () => {
  const me = { x: 0, y: 0 };
  const mobs = [
    { id: "near", x: 100, y: 0, hp: 5 },
    { id: "edge", x: -330, y: 0, hp: 5 },
    { id: "beyond", x: -400, y: 0, hp: 5 },
    { id: "dead", x: -50, y: 0, hp: 0 },
  ];
  assert.equal(pickNearestInReach(me, mobs, 320, "edge", 24)?.id, "edge", "330 ≤ 320 + 24");
  assert.equal(pickNearestInReach(me, mobs, 320, "edge")?.id, "near", "ไม่มีระยะเผื่อ: 330 เกิน เลือกเอง");
  assert.equal(pickNearestInReach(me, mobs, 320, "beyond", 24)?.id, "near", "เกินระยะ + เผื่อ: เซิร์ฟเวอร์เลือกเอง");
  assert.equal(pickNearestInReach(me, mobs, 320, "dead", 24)?.id, "near", "เสนอตัวที่ตาย: ไม่ใช้");
  assert.equal(pickNearestInReach(me, mobs, 320, "ghost", 24)?.id, "near", "รหัสที่ไม่มี: ไม่ใช้");
});

test("คอมโบ: คลิกในช่วงคอมโบได้จังหวะถัดไป เลยช่วงแล้วเริ่มใหม่ จังหวะสุดท้ายวนกลับ", () => {
  const base = { stageCount: 3, windowMs: 400 };
  assert.equal(nextComboIndex({ ...base, lastIndex: null, lastEndsAt: 0, now: 0 }), 0);
  assert.equal(nextComboIndex({ ...base, lastIndex: 0, lastEndsAt: 1000, now: 1400 }), 1);
  assert.equal(nextComboIndex({ ...base, lastIndex: 0, lastEndsAt: 1000, now: 1401 }), 0);
  assert.equal(nextComboIndex({ ...base, lastIndex: 2, lastEndsAt: 1000, now: 1000 }), 0);
});

test("ดาเมจผู้เล่น: คูณเลเวลและคริติคอล ปัดเป็นจำนวนเต็ม", () => {
  const roll = (level: number, r: number) =>
    rollPlayerDamage({ baseDamage: 20, level, rng: () => r, criticalChance: 0.05, criticalMultiplier: 1.5 });
  assert.deepEqual(roll(1, 0.5), { damage: 20, critical: false });
  assert.deepEqual(roll(1, 0.01), { damage: 30, critical: true });
  assert.deepEqual(roll(3, 0.5), { damage: 22, critical: false }, "เลเวล 3: ×1.12 = 22.4");
});

test("แบ่ง EXP ตามดาเมจ ผลรวมเท่าเดิมเสมอ", () => {
  assert.deepEqual(
    splitExpByDamage(12, [
      { playerId: "a", damage: 78 },
      { playerId: "b", damage: 42 },
    ]),
    [
      { playerId: "a", exp: 8 },
      { playerId: "b", exp: 4 },
    ],
  );
  assert.deepEqual(splitExpByDamage(12, [{ playerId: "solo", damage: 120 }]), [{ playerId: "solo", exp: 12 }]);
  const three = splitExpByDamage(10, [
    { playerId: "x", damage: 1 },
    { playerId: "y", damage: 1 },
    { playerId: "z", damage: 1 },
  ]);
  assert.equal(three.reduce((t, r) => t + r.exp, 0), 10);
  assert.deepEqual(three.map((r) => r.exp), [4, 3, 3], "เสมอกันให้คนที่ตีก่อน");
  const rng = createRng(9);
  for (let i = 0; i < 200; i++) {
    const shares = Array.from({ length: randomInt(rng, 1, 5) }, (_, k) => ({ playerId: `p${k}`, damage: randomInt(rng, 0, 90) }));
    const total = randomInt(rng, 0, 500);
    const sum = splitExpByDamage(total, shares).reduce((t, r) => t + r.exp, 0);
    assert.equal(sum, shares.some((s) => s.damage > 0) ? total : 0);
  }
  assert.equal(topDamagePlayer([{ playerId: "a", damage: 40 }, { playerId: "b", damage: 40 }]), "a");
  assert.equal(topDamagePlayer([]), null);
});

test("EXP และเลเวล: ขึ้นเลเวลเมื่อครบ EXP ที่เกินยกไป ขึ้นหลายเลเวลได้ หยุดที่เลเวลสูงสุด", () => {
  assert.equal(EXP_TO_NEXT.length, MAX_LEVEL - 1, "มีตารางครบทุกเลเวลจนถึงเลเวลสูงสุด");
  // (G4.27) ตารางที่เจ้าของอนุมัติ 23 ธ.ค. 2026 · (G6.92 25 ธ.ค.) Lv 2–10 ใหญ่ขึ้นตามฝูงมอนและตีหมู่ (เดิม 130 210 300 430 560 700 850 1000)
  // (G4.31 เจ้าของสั่ง 26 ธ.ค. "เวลไวขึ้น") Lv 10 ใน 8–10 นาที Lv 20 ใน 40–50 นาทีของการเล่นจริง · แต่ละขั้นไม่น้อยกว่าขั้นก่อน
  for (let i = 1; i < EXP_TO_NEXT.length; i++) assert.ok(EXP_TO_NEXT[i]! > EXP_TO_NEXT[i - 1]!, `Lv ${i + 1}`);
  assert.deepEqual([...EXP_TO_NEXT], [60, 230, 290, 480, 680, 830, 1020, 1300, 1500, 2300, 2700, 3000, 3500, 3900, 4500, 5600, 6100, 6400, 6900,
    // G4.33 (27 ธ.ค.) Lv 20 → 49
    7600, 8900, 10200, 11600, 13000, 14000, 15000, 16100, 17200, 18400,
    19600, 20800, 22000, 23500, 25000, 26600, 28200, 29600, 31000, 32400,
    33800, 35400, 37000, 38700, 40400, 41800, 43200, 44600, 46000, 47400]); // ช่องท้าย G4.39 (29 ธ.ค.) Lv 49 → 50
  assert.deepEqual(applyExpGain(1, 0, 12), { level: 1, exp: 12, expToNext: 60, leveledUp: false, levelsGained: 0 });
  assert.deepEqual(applyExpGain(1, 55, 12), { level: 2, exp: 7, expToNext: 230, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyExpGain(1, 0, 60 + 230 + 5), { level: 3, exp: 5, expToNext: 290, leveledUp: true, levelsGained: 2 });
  // (G4.39) 29 ธ.ค. เพดานเลเวล 50 ทั้งเกม ไม่ขึ้นกับแมพที่เปิด (เดิม 49 จาก G4.33)
  assert.equal(MAX_LEVEL, 50);
  assert.deepEqual(applyExpGain(9, 1490, 50), { level: 10, exp: 40, expToNext: 2300, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyExpGain(19, 6890, 50), { level: 20, exp: 40, expToNext: 7600, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyExpGain(20, 0, 999), { level: 20, exp: 999, expToNext: 7600, leveledUp: false, levelsGained: 0 }, "ตัวที่เคยตันที่ 20 เก็บต่อได้");
  assert.deepEqual(applyExpGain(48, 45990, 50), { level: 49, exp: 40, expToNext: 47400, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyExpGain(49, 47390, 50), { level: 50, exp: 0, expToNext: 0, leveledUp: true, levelsGained: 1 });
  assert.deepEqual(applyExpGain(50, 0, 999), { level: 50, exp: 0, expToNext: 0, leveledUp: false, levelsGained: 0 });
});

test("(G4.27) EXP จากมอนที่เลเวลต่ำกว่า: ห่าง 5 เหลือ 70% ห่าง 8 เหลือ 40% ห่าง 11 เหลือ 10% · ปัดลง ไม่ต่ำกว่า 1", () => {
  const at = (below: number, exp = 100) => expAfterLevelGap(exp, 15, 15 - below);
  // (G4.43) Lv 15 ล่าได้ 75% · คูณกับเลเวลห่างแล้วปัดลงครั้งเดียว · (G4.44) ห่าง 15 ขึ้นไป = 0
  assert.deepEqual([0, 4, 5, 7, 8, 10, 11, 14, 15, 40].map((below) => at(below)), [75, 75, 52, 52, 30, 30, 7, 7, 0, 0]);
  assert.equal(expAfterLevelGap(100, 3, 12), 100, "มอนเลเวลสูงกว่าได้เต็ม ไม่ได้เพิ่ม");
  assert.equal(at(8, 12), 3, "3.6 ปัดลง");
  assert.deepEqual([5, 8, 11, 15].map((below) => at(below, 1)), [1, 1, 1, 0], "EXP 1 ยังได้ 1 จนกว่าจะห่างเกินไป");
  assert.equal(at(11, 0), 0, "ไม่มี EXP ก็ไม่แถม");
});

test("ดรอป (G6.46): สุ่มทุกแถว ได้หลายแถวเก็บชิ้นที่หายากสุดชิ้นเดียว จำนวน 1 · ไม่ได้สักแถว = ไม่ดรอป · seed เดิมผลเดิม", () => {
  const table = [
    { itemTypeId: "a", chance: 0.8, min: 1, max: 2 },
    { itemTypeId: "b", chance: 0.6, min: 2, max: 6 },
    { itemTypeId: "c", chance: 0.3, min: 1, max: 1 },
    { itemTypeId: "d", chance: 0.3, min: 1, max: 1 },
  ];
  // ทุกแถวสำเร็จ: c กับ d หายากเท่ากัน เอาแถวที่มาก่อน · จำนวน 1 แม้ตารางบอก 2–6
  assert.deepEqual(rollDrops(table, () => 0.1, 1), [{ itemTypeId: "c", qty: 1 }]);
  // สำเร็จแค่ a กับ b (0.5 < 0.6 แต่ไม่ < 0.3) = เก็บ b ที่หายากกว่า จำนวน 1
  assert.deepEqual(rollDrops(table, () => 0.5, 1), [{ itemTypeId: "b", qty: 1 }]);
  assert.deepEqual(rollDrops(table, () => 0.99, 1), []);
  // ใช้ rng แถวละ 1 ครั้งเสมอ (ไม่สุ่มจำนวนเพิ่ม)
  let calls = 0;
  rollDrops(table, () => (calls++, 0.1), 1);
  assert.equal(calls, table.length);
  // ทั้ง seed ได้ไม่เกิน 1 ชิ้น
  const rng = createRng(5);
  for (let i = 0; i < 2000; i++) {
    const out = rollDrops(table, rng, 1);
    assert.ok(out.length <= 1 && out.every((d) => d.qty === 1));
  }
  assert.deepEqual(rollDrops(table, createRng(5), 1), rollDrops(table, createRng(5), 1));
});

test("G7.101 an existing sample above the public cap (50 since G4.39) keeps its level and equipment eligibility",()=>{
  assert.deepEqual(applyExpGain(60,0,30),{level:60,exp:0,expToNext:0,leveledUp:false,levelsGained:0});
});
