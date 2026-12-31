// (G4.43 G4.44 เจ้าของเลือกแบบ A 30 ธ.ค. 2026) อัตรา EXP จากการล่าและตารางเลเวลห่าง · coord/balance-proposal-v3.md
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXP_TO_NEXT, HUNT_EXP, MAX_LEVEL, expAfterLevelGap, huntExpPct, levelGap } from "../../src/data/progression.ts";
import { MONSTER_TYPES } from "../../src/data/slime.ts";
import { PARTY, type PartyLootMode } from "../../src/data/party.ts";
import { planKillDrops, type KillParty } from "../../src/rules/party.ts";
import { createRng } from "../../src/rules/random.ts";

test("G4.44 ตารางเลเวลห่างตรงกับที่เจ้าของเลือก ทุกขอบขั้น", () => {
  const want: [number, number, number][] = [
    [40, 10, 100], [20, 10, 100], [19, 30, 100], [15, 30, 100], [14, 60, 100], [10, 60, 100], [9, 100, 100], [0, 100, 100],
    [-4, 100, 100], [-5, 70, 100], [-7, 70, 100], [-8, 40, 100], [-9, 40, 100], [-10, 40, 70], [-11, 10, 70], [-14, 10, 70],
    [-15, 0, 50], [-19, 0, 50], [-20, 0, 40], [-29, 0, 40], [-30, 0, 30], [-49, 0, 30],
  ];
  for (const [diff, exp, drop] of want) assert.deepEqual(levelGap(60, 60 + diff), { exp, drop }, `มอนเทียบเรา ${diff}`);
});

test("G4.54 เลเวลห่างแค่ไหนของก็ยังดรอปได้ และยิ่งห่างยิ่งยาก: มอนทุกชนิดในเกม ผู้เล่นทุกเลเวล", () => {
  const levels = [...new Set(Object.values(MONSTER_TYPES).map((m) => m.level ?? 1))];
  assert.ok(levels.length > 20);
  for (const monster of levels) {
    let before = 100;
    for (let me = 1; me <= MAX_LEVEL; me++) {
      const { drop } = levelGap(me, monster);
      assert.ok(drop >= 30 && drop <= before, `เรา ${me} มอน ${monster}: ${drop}%`);
      before = drop;
    }
  }
  const full = kills(6000, {}).hi!;
  const far = kills(6000, { hi: levelGap(50, 1).drop }).hi!;
  assert.ok(Math.abs(far / full - 0.3) < 0.05, `Lv 50 ล่ามอน Lv 1: ${far} จาก ${full}`);
});

test("G4.43 ลดเฉพาะ EXP จากการล่าตั้งแต่ Lv 10 · Lv 1–9 เท่าเดิม · ตาราง EXP ต่อเลเวลไม่เปลี่ยน", () => {
  assert.deepEqual([1, 9, 10, 50].map(huntExpPct), [100, 100, 75, 75]);
  assert.deepEqual(HUNT_EXP, { fromLevel: 10, pct: 75 });
  assert.equal(expAfterLevelGap(200, 9, 9), 200);
  assert.equal(expAfterLevelGap(200, 10, 10), 150);
  assert.equal(expAfterLevelGap(200, 50, 42), 60, "Lv 50 ล่ามอนสูงสุดของเกม Lv 42: 40% × 75%");
  assert.equal(EXP_TO_NEXT.reduce((a, b) => a + b, 0), 850_290, "เซฟเดิมไม่ถอยเลเวล");
});

const TABLE = [{ itemTypeId: "x", chance: 1, min: 1, max: 1 }];
const party = (eligible: string[], loot: PartyLootMode): KillParty => ({ partyId: "p", exp: "equal", loot, eligible, turn: (among) => among[0]! });
const kills = (n: number, pct: Record<string, number>, loot?: PartyLootMode, damage = { hi: 9, lo: 1 }) => {
  const rng = createRng(44);
  const got: Record<string, number> = { hi: 0, lo: 0 };
  const p = loot && party(["hi", "lo"], loot);
  const shares = p ? Object.entries(damage).map(([playerId, d]) => ({ playerId, damage: d })) : [{ playerId: "hi", damage: 5 }];
  for (let i = 0; i < n; i++)
    for (const d of planKillDrops({ table: TABLE, level: 60, shares, partyOf: () => p, rng, stackCap: () => 1, dropPct: (id) => pct[id] ?? 100 })) got[d.ownerId!]!++;
  return got;
};

test("G4.44 ของดรอป: 100% ไม่ใช้ rng เพิ่ม · 50% ได้ราวครึ่ง · 0% ไม่ได้เลย", () => {
  const plain = (dropPct?: () => number) => {
    const rng = createRng(5);
    return Array.from({ length: 200 }, () => planKillDrops({ table: TABLE, level: 60, shares: [{ playerId: "hi", damage: 5 }], partyOf: () => undefined, rng, stackCap: () => 1, ...(dropPct ? { dropPct } : {}) }).length);
  };
  assert.deepEqual(plain(() => 100), plain(), "เต็ม = ผลเดิมทุกครั้ง");
  const full = kills(4000, {}).hi!;
  const half = kills(4000, { hi: 50 }).hi!;
  assert.ok(Math.abs(half / full - 0.5) < 0.06, `${half} จาก ${full}`);
  assert.equal(kills(4000, { hi: 0 }).hi, 0);
});

test("G4.44 ปาร์ตี้: ของใครของมันคิดรายคน · ของที่สุ่มร่วมกันใช้เลเวลของคนที่ทำดาเมจมากสุด", () => {
  const own = kills(2000, { hi: 0 }, "personal");
  assert.equal(own.hi, 0, "คนเลเวลสูงเกินไม่ได้ของตัวเอง");
  assert.ok(own.lo! > 0, "เพื่อนเลเวลพอดียังได้");
  for (const loot of ["first-come", "random", "equal"] as const) {
    const carried = kills(2000, { hi: 0 }, loot);
    assert.equal(carried.hi! + carried.lo!, 0, `${loot}: คนเลเวลสูงฆ่าให้ ไม่มีของ`);
    const helped = kills(2000, { hi: 0 }, loot, { hi: 1, lo: 9 });
    assert.ok(helped.hi! + helped.lo! > 0, `${loot}: คนเลเวลพอดีเป็นคนตีหลัก มีของ`);
  }
  assert.equal(PARTY.loot.defaultMode, "personal");
});
