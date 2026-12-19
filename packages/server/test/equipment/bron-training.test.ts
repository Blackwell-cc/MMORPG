import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { seatCombatStats } from "../../src/growth/combat-stats.ts";
import { PlayerState } from "../../src/rooms/state.ts";
import { syncGearBonus } from "../../src/rooms/gear.ts";

test("G8.33 · training stats agree with HUD, repeated reads and swaps cannot heal", async () => {
  const seat = new GrowthSeat(await createMemoryGrowthLedger().loadGrowth("bron"), 10);
  const p = new PlayerState();
  p.level = 10; // (G7.75) HP สูงสุดคิดใหม่ทั้งก้อนที่เลเวลของตัวละคร
  const base = seatCombatStats(seat, 10);
  p.maxHp = base.maxHp;
  p.hp = 40;
  for (const [slot, id] of [["head","hat.training-cap"], ["body","top.training-shirt"], ["legs","bottom.training-pants"], ["right-hand","weapon.training-sword"]] as const) p.gear.set(slot, id);
  syncGearBonus(p, seat);
  syncGearBonus(p, seat);
  const stats = seatCombatStats(seat, 10);
  assert.equal(p.hp, 40);
  assert.equal(p.maxHp, base.maxHp + 10);
  assert.equal(stats.def, base.def + 3);
  assert.equal(stats.atk, base.atk + 4);
  assert.deepEqual(seat.snapshot(10).combat, stats);
  p.mageTrial = true;
  p.gear.set("right-hand", "weapon.training-staff");
  syncGearBonus(p, seat);
  assert.equal(seatCombatStats(seat, 10).matk, base.matk + 4);
  assert.equal(seatCombatStats(seat, 10).atk, base.atk);
  p.hp = p.maxHp;
  p.gear.clear();
  syncGearBonus(p, seat);
  assert.equal(p.hp, base.maxHp);
  assert.deepEqual(seat.snapshot(10).combat, base);
});
