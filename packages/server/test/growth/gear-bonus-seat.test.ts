// (G7.75 · แชมป์ ทีม H 19 ธ.ค. 2026) ค่าพลังของที่นั่งรวมค่าจากอุปกรณ์ทางเดียว
// สวิตช์เปิด (Warrior): อุปกรณ์เข้าสูตร G4.20 ทาง input.gear = ตัวเลขเดียวกับที่หน้าตัวละครคิด (stat-preview previewInSync)
// HP จากอุปกรณ์ได้ % หัวใจเหล็กด้วย · สวิตช์ปิด: บวกบนค่าตามเลเวลแบบ G8.33
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { warriorCombatStats } from "@upclass/shared/rules/derived-stats.ts";
import { effectiveStats, skillRanksOf } from "@upclass/shared/rules/growth.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { seatCombatStats, setCombatStats } from "../../src/growth/combat-stats.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { PlayerState } from "../../src/rooms/state.ts";
import { syncGearBonus } from "../../src/rooms/gear.ts";

afterEach(() => setCombatStats(false));

async function seatWithHeart(rank: number) {
  const seat = new GrowthSeat(await createMemoryGrowthLedger().loadGrowth("gear-seat"), 10);
  seat.record.skillsLearned = { ...seat.record.skillsLearned, "warrior.heart": rank };
  return seat;
}
const GEAR = { atk: 7, matk: 0, def: 3, hp: 15 };

test("สวิตช์เปิด: เท่ากับสูตรที่หน้าตัวละครใช้ (gear เข้า warriorCombatStats) ทั้งไม่มีและมีหัวใจเหล็ก", async () => {
  setCombatStats(true);
  for (const rank of [0, 3]) {
    const seat = await seatWithHeart(rank);
    assert.equal(seat.combatLive, true);
    const bare = seatCombatStats(seat, 10);
    seat.gearBonus = { ...GEAR };
    const worn = seatCombatStats(seat, 10);
    const client = warriorCombatStats({
      level: 10, jobId: seat.jobId, stats: effectiveStats(seat.record.statsAdded),
      skillRanks: skillRanksOf(seat.record.skillsLearned), gear: { atk: 7, def: 3, matk: 0, hp: 15 },
    }, true);
    assert.deepEqual(worn, client, `heart ${rank}`);
    assert.equal(worn.atk, bare.atk + 7);
    assert.equal(worn.def, bare.def + 3);
    if (rank === 0) assert.equal(worn.maxHp, bare.maxHp + 15);
    else assert.ok(worn.maxHp > bare.maxHp + 15, "HP จากอุปกรณ์ได้ % หัวใจเหล็ก");
  }
});

test("สวิตช์ปิด: บวกบนค่าตามเลเวล (แบบ G8.33)", async () => {
  const seat = await seatWithHeart(0);
  assert.equal(seat.combatLive, false);
  const bare = seatCombatStats(seat, 10);
  seat.gearBonus = { ...GEAR };
  const worn = seatCombatStats(seat, 10);
  assert.deepEqual([worn.atk, worn.def, worn.matk, worn.maxHp, worn.live], [bare.atk + 7, bare.def + 3, bare.matk, bare.maxHp + 15, false]);
});

// (G8.35 แชมป์ 19 ธ.ค. 2026) ดาบพรานป่า +6: เซิร์ฟเวอร์ (PlayerState.gear + forgeLevels → syncGearBonus) ตรงกับหน้าตัวละคร (activeGearTotals)
// ATK 7 จากตัวดาบ + 6 จากตีบวก = 13 · ทั้งสวิตช์ค่าพลังเปิดและปิด
async function forgedSix(rank: number) {
  const seat = await seatWithHeart(rank);
  const p = new PlayerState();
  p.level = 10;
  p.gear.set("right-hand", ITEM.trackerSword);
  p.forgeLevels.set("right-hand", 6);
  const bare = seatCombatStats(seat, 10);
  syncGearBonus(p, seat);
  const w = activeGearTotals([{ slot: "right-hand", itemTypeId: ITEM.trackerSword, forgeLevel: 6 }], "warrior");
  assert.deepEqual(seat.gearBonus, { atk: w.atk, matk: w.matk, def: w.def, hp: w.hp }, "server = window");
  assert.equal(w.atk, 7 + 6);
  return { seat, bare, w };
}

test("G8.35 สวิตช์เปิด: ดาบ +6 เซิร์ฟเวอร์เท่ากับสูตรหน้าตัวละคร", async () => {
  setCombatStats(true);
  for (const rank of [0, 3]) {
    const { seat, bare, w } = await forgedSix(rank);
    const worn = seatCombatStats(seat, 10);
    const client = warriorCombatStats({
      level: 10, jobId: seat.jobId, stats: effectiveStats(seat.record.statsAdded),
      skillRanks: skillRanksOf(seat.record.skillsLearned), gear: { atk: w.atk, def: w.def, matk: w.matk, hp: w.hp },
    }, true);
    assert.deepEqual(worn, client, `heart ${rank}`);
    assert.equal(worn.atk, bare.atk + 13);
  }
});

test("G8.35 สวิตช์ปิด: ดาบ +6 บวกบนค่าตามเลเวล", async () => {
  const { seat, bare } = await forgedSix(0);
  const worn = seatCombatStats(seat, 10);
  assert.deepEqual([worn.atk, worn.def, worn.matk, worn.maxHp, worn.live], [bare.atk + 13, bare.def, bare.matk, bare.maxHp, false]);
});
