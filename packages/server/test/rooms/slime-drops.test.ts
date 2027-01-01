// ของดรอปของสไลม์ไม่มีเหรียญ (เจ้าของสั่ง 13 ธ.ค.: เงินได้จากขายของที่ดรอป ร้านรับซื้อของทีม ข) · เจ้าของไฟล์: ลูกทีม ก
// เส้นทางผ่านห้องจริง (ฆ่าแล้วดูของบนพื้น) อยู่ใน field-combat.test.ts และ loot/coin-room.test.ts ของทีม ข
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { MONSTER_TYPES, SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { MEADOW_DROPS } from "@upclass/shared/data/youngleaf.ts";
import { dropOdds, rollDrops } from "@upclass/shared/rules/combat.ts";
import { DROP_RATE } from "@upclass/shared/data/drop-rate.ts";
import { createRng } from "@upclass/shared/rules/random.ts";

test("สไลม์ไม่ดรอปเหรียญ: ตารางไม่มีแถวเหรียญ สุ่ม 20,000 ตัวไม่มีเหรียญเลย · (G6.46) ตัวละไม่เกิน 1 ชิ้น · ชนิดเหรียญยังอยู่ให้ร้านจ่าย", () => {
  for (const def of Object.values(MONSTER_TYPES)) {
    assert.equal(def.drops.some((d) => d.itemTypeId === ITEM.coin), false, `${def.typeId} ไม่มีแถวเหรียญ`);
  }
  // (G7.21 แชมป์ 15 ธ.ค. 2026 แก้ตั้งใจ) สไลม์ใช้ตาราง 7 แถวของ Codex (meadow-01.md) แทนเยลลี่แถวเดียว · แถวเยลลี่ยังเท่าเดิม
  assert.equal(SLIME_LEAF.drops, MEADOW_DROPS["leaf-slime"]);
  assert.equal(SLIME_LEAF.drops[0]!.itemTypeId, ITEM.slimeJelly);
  const rng = createRng(13);
  let jelly = 0;
  let coins = 0;
  const N = 20_000;
  for (let i = 0; i < N; i++) {
    const out = rollDrops(SLIME_LEAF.drops, rng, SLIME_LEAF.level);
    assert.ok(out.length <= 1 && out.every((d) => d.qty === 1), "(G6.46) ตัวละไม่เกิน 1 ชิ้น จำนวน 1");
    for (const d of out) {
      if (d.itemTypeId === ITEM.coin) coins += d.qty;
      if (d.itemTypeId === ITEM.slimeJelly) jelly++;
    }
  }
  assert.equal(coins, 0);
  // (G6.46) เยลลี่เป็นแถวที่ง่ายสุด ได้เมื่อแถวอื่นไม่ได้เลย: โอกาสแถวแรก × ผลคูณ (1 − โอกาสแถวอื่น) ≈ 51%
  const winner = SLIME_LEAF.drops.slice(1).reduce((p, r) => p * (1 - r.chance), SLIME_LEAF.drops[0]!.chance);
  assert.ok(Math.abs(winner - SLIME_LEAF.drops[0]!.winnerChance!) < 1e-12);
  // (G6.109) วัตถุดิบเหลือตาม DROP_RATE
  const expected = winner * DROP_RATE.material!;
  assert.ok(Math.abs(jelly / N - expected) < 0.02, `เยลลี่ตก ${((jelly / N) * 100).toFixed(1)}% (คาด ${(expected * 100).toFixed(1)}%)`);
  assert.equal(ITEM_TYPES[ITEM.coin]?.maxStack, 999_999, "ชนิดเหรียญยังอยู่ในตารางของ");
});

test("(G6.46) มอนทั่วไปทุกชนิด: ตัวละไม่เกิน 1 ชิ้น จำนวน 1 · ของที่หายากที่สุดตกในอัตราเดิมพอดี (G6.109: ตามโอกาสจริงของ dropOdds) · ของง่ายและจำนวนลดลง", () => {
  for (const def of Object.values(MONSTER_TYPES)) {
    if (def.boss) {
      // Field bosses have their own personal rolls, never enter planKillDrops.
      assert.equal(def.drops.length,0);
      continue;
    }
    const table = def.drops;
    const rarest = [...table].sort((x, y) => x.chance - y.chance)[0]!;
    const common = [...table].sort((x, y) => y.chance - x.chance)[0]!;
    const rng = createRng(29);
    const N = 40_000;
    let rare = 0;
    let easy = 0;
    let empty = 0;
    for (let i = 0; i < N; i++) {
      const out = rollDrops(table, rng, def.level);
      assert.ok(out.length <= 1, `${def.typeId} ได้ ${out.length} ชิ้น`);
      if (out.length === 0) empty++;
      for (const d of out) {
        assert.equal(d.qty, 1);
        if (d.itemTypeId === rarest.itemTypeId) rare++;
        if (d.itemTypeId === common.itemTypeId) easy++;
      }
    }
    // (G6.109) The expected numbers come from dropOdds (same rule as the screens), which drop-rate.test.ts checks against Codex's own final odds.
    const odds = dropOdds(table, def.level);
    const none = 1 - [...odds.values()].reduce((n, p) => n + p, 0);
    // G6.189 รอ Codex: มอน 3 ชนิดของที่ราบอัสนีบาต (แมพยังปิด) ไม่มีสมุนไพร จึงว่างราว 70%
    const most = /^hollow\.tp-(coil|jaw|arch)\./.test(def.typeId) ? 0.71 : 0.63;
    assert.ok(none > 0.55 && none < most, `${def.typeId} ไม่ต้องตกทุกตัว: ว่าง ${(none * 100).toFixed(1)}%`);
    assert.ok(Math.abs(empty / N - none) < 0.01, `${def.typeId} ไม่ดรอป ${((empty / N) * 100).toFixed(1)}% (คาด ${(none * 100).toFixed(1)}%)`);
    // ของหายากสุด: ±3 ส่วนเบี่ยงเบนมาตรฐานของการสุ่ม
    const pRare = odds.get(rarest.itemTypeId)!;
    const sd = Math.sqrt(N * pRare * (1 - pRare));
    assert.ok(Math.abs(rare - N * pRare) <= 3 * sd + 1, `${def.typeId} ${rarest.itemTypeId} ${rare}/${N} (โอกาส ${pRare})`);
    assert.ok(Math.abs(easy / N - odds.get(common.itemTypeId)!) < 0.01, `${def.typeId} ${common.itemTypeId} ${(easy / N).toFixed(3)}`);
  }
});
