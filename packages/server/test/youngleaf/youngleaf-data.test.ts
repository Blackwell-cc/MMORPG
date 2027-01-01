import { withLevelBreak } from "@upclass/shared/data/slime.ts";
// (G6.3 / G7.21 แชมป์ 15 ธ.ค. 2026) ข้อมูลมอนทุ่งใบอ่อนในเกมต้องตรงกับสมุดมอนของ Codex (data/Monster/<key>.json ส่วน design)
// ถ้า Codex ปรับ JSON แล้วเทสต์นี้ล้ม ให้แก้ packages/shared/src/data/youngleaf.ts ตาม (ค่าทดลองทั้งหมด)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEM, ITEM_TYPES, MEADOW_LOOT_ITEM_IDS } from "@upclass/shared/data/items.ts";
import { getMove, MOVES } from "@upclass/shared/data/moves.ts";
import { SELL_PRICES, lootPrice, sellPriceAt } from "@upclass/shared/data/shop.ts";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES, SLIME_LEAF, type MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import {
  MEADOW_BASE_DROPS, MEADOW_DROPS,
  PROPOSED_GEAR_DROPS,
  YOUNGLEAF_BODY_RADIUS,
  YOUNGLEAF_MOVE_KEYS,
  YOUNGLEAF_SITES,
  YOUNGLEAF_TYPES,
} from "@upclass/shared/data/youngleaf.ts";

interface CodexDrop { name: string; itemTypeId: string | null; chance: number; min: number; max: number; sellPrice: number; pool: string }
interface CodexMove { key: string; damage: number; windupMs: number; periodMs: number; area: { shape: string; reach: number; angleDeg?: number; width?: number } }
interface CodexMonster {
  key: string;
  name: string;
  design: {
    level: number;
    combat: { maxHp: number; exp: number; aggroRadius: number; chaseSpeed: number; shield: { max: number; stunMs: number; bonusPct: number } };
    drops: CodexDrop[];
    moves: CodexMove[];
  };
}

const codex = (key: string): CodexMonster =>
  JSON.parse(readFileSync(new URL(`../../../../data/Monster/${key}.json`, import.meta.url), "utf8")) as CodexMonster;
const KEYS = ["leaf-slime", "puffcap", "sprout-bun", "pebble-crab", "acorn-beetle", "rookie-goblin"];
const byKey = (key: string): MonsterTypeDef => Object.values(MONSTER_TYPES).find((t) => t.codexKey === key)!;

test("ตารางต้นทางก่อนปรับเรท G7.68 ทั้ง 6 ชนิดตรงกับ JSON ของ Codex: ของ โอกาส จำนวน กลุ่ม และราคารับซื้อ · รหัส null ใช้ชื่อเทียบ", () => {
  for (const key of KEYS) {
    const rows = codex(key).design.drops;
    const ours = MEADOW_BASE_DROPS[key]!;
    // (G7.75 ทีม H) ตารางจริงตรง JSON ของ Codex ทุกแถว · แถวของเดิมที่ G8.33 เสนอแยกไว้ (PROPOSED_GEAR_DROPS) ยังไม่เปิด
    assert.equal(ours.length, rows.length, key);
    for (const extra of PROPOSED_GEAR_DROPS[key] ?? []) {
      assert.equal(extra.pool, "equipment");
      assert.ok(extra.chance > 0 && extra.chance <= .005);
      assert.deepEqual([extra.min, extra.max], [1, 1]);
    }
    assert.deepEqual(byKey(key).drops, MEADOW_DROPS[key], `${key} ใช้ตารางนี้ (G7.68 paired จาก MEADOW_BASE_DROPS)`);
    rows.forEach((d, i) => {
      const o = ours[i]!;
      if (d.itemTypeId) assert.equal(o.itemTypeId, d.itemTypeId, `${key} แถว ${i}`);
      assert.equal(ITEM_TYPES[o.itemTypeId]?.name, o.itemTypeId === "weapon.tracker-sword" ? "ดาบยาวพรานป่า" : d.name, `${key} แถว ${i} ชื่อ`);
      assert.deepEqual([o.chance, o.min, o.max, o.pool], [d.chance, d.min, d.max, d.pool], `${key} แถว ${i}`);
      // (G6.109) ของทั่วไปรับซื้อแพงขึ้นเพราะตกน้อยลง · ส่วนผสมยาของพริมคงราคาของ Codex
      const price = lootPrice(o.itemTypeId, d.pool, d.sellPrice);
      assert.equal(SELL_PRICES[o.itemTypeId], price, `${key} ${d.name} ราคา`);
      assert.equal(sellPriceAt("town-buyer", o.itemTypeId), price, `ร้านรับซื้อรับ ${d.name}`);
      assert.ok(d.max <= ITEM_TYPES[o.itemTypeId]!.maxStack);
    });
    // แหวนอำพันแถวเดียวต่อชนิด 0.05% (สุ่มครั้งเดียวต่อการตาย ห้ามสุ่มรอบแมพเพิ่ม)
    assert.deepEqual(ours.filter((r) => r.pool === "mapRare").map((r) => [r.itemTypeId, r.chance]), [[ITEM.amberRing, 0.0005]]);
  }
  // แถวเยลลี่ของสไลม์เท่าเดิม
  assert.deepEqual(MEADOW_BASE_DROPS["leaf-slime"]![0], { itemTypeId: ITEM.slimeJelly, chance: 0.8, min: 1, max: 2, pool: "material" });
});

test("รหัสของใหม่ 26 ชิ้น: ภาษาอังกฤษแบบทะเบียน Codex ไม่ซ้ำ มีชื่อ ราคา และอยู่ในตารางดรอป · ไอคอนอนุมัติ 20 ชิ้นตรงชื่อไฟล์", () => {
  assert.equal(MEADOW_LOOT_ITEM_IDS.length, 26);
  assert.equal(new Set(MEADOW_LOOT_ITEM_IDS).size, 26);
  const dropped = new Set(Object.values(MEADOW_DROPS).flatMap((rows) => rows.map((r) => r.itemTypeId)));
  for (const id of MEADOW_LOOT_ITEM_IDS) {
    assert.match(id, /^(herb|meadow|ring)\.[a-z][a-z0-9-]*$/, id);
    assert.ok(ITEM_TYPES[id], id);
    assert.equal(ITEM_TYPES[id]!.itemTypeId, id);
    assert.ok(SELL_PRICES[id]! > 0, id);
    assert.ok(dropped.has(id), `${id} ตกจากมอนสักชนิด`);
  }
  assert.equal(ITEM_TYPES[ITEM.amberRing]!.maxStack, 1);
  // รหัสสมุนไพรตรงทะเบียน Codex (data/Item/field-loot-v1/catalog.json)
  const catalog = JSON.parse(readFileSync(new URL("../../../../data/Item/field-loot-v1/catalog.json", import.meta.url), "utf8")) as { items: { key: string; name: string }[] };
  for (const id of [ITEM.hibiscus, ITEM.bluebell]) assert.equal(catalog.items.find((i) => i.key === id)?.name, ITEM_TYPES[id]!.name, id);
  // ไอคอน 01–20 (art/final/youngleaf-icons-v1) ใช้ชื่อไฟล์เดียวกับท้ายรหัส · 3 ชิ้นที่ยังไม่มีภาพคือวัตถุดิบของปู ด้วง กอบลิน + เห็ดม่วง ใบอ่อน แหวน
  const manifest = JSON.parse(readFileSync(new URL("../../../../art/final/youngleaf-icons-v1/manifest.json", import.meta.url), "utf8")) as { items: { id: string; label: string }[] };
  assert.equal(manifest.items.length, 20);
  for (const icon of manifest.items) {
    const id = MEADOW_LOOT_ITEM_IDS.find((x) => x.endsWith(`.${icon.id}`));
    assert.ok(id, icon.id);
    assert.equal(ITEM_TYPES[id]!.name, icon.label, icon.id);
  }
});

test("ชนิดมอนใหม่ 5 ชนิด: เลเวล HP EXP ความเร็ว โล่ ท่า ตรงกับ JSON · ไม่ตีก่อน เกิดใหม่ 8 วินาที ตัว 22", () => {
  assert.equal(YOUNGLEAF_TYPES.length, 5);
  assert.deepEqual(FIELD_MONSTER_TYPE_IDS, [SLIME_LEAF.typeId, ...YOUNGLEAF_TYPES.map((t) => t.typeId)]);
  for (const t of YOUNGLEAF_TYPES) {
    const c = codex(t.codexKey!);
    const combat = c.design.combat;
    assert.deepEqual(MONSTER_TYPES[t.typeId], withLevelBreak(t));
    assert.equal(t.name, c.name);
    assert.deepEqual([t.level, t.maxHp, t.exp, t.chaseSpeed], [c.design.level, combat.maxHp, combat.exp, combat.chaseSpeed], t.typeId);
    assert.deepEqual(t.shield, combat.shield, t.typeId);
    assert.equal(t.aggroRadius, 0);
    assert.equal(combat.aggroRadius, 0);
    assert.equal(t.respawnMs, 8000);
    assert.equal(t.bodyRadius, YOUNGLEAF_BODY_RADIUS);
    assert.equal(t.bodyRadius, 22);
    // ท่าเดียว: ตรงกับ design.moves[0]
    const [step] = t.attackCycle;
    const cm = c.design.moves[0]!;
    assert.equal(t.attackCycle.length, 1);
    assert.equal(step!.move.moveId, YOUNGLEAF_MOVE_KEYS[cm.key]);
    assert.equal(getMove(step!.move.moveId), step!.move, "ลงทะเบียนใน MOVES");
    const beat = step!.move.beats[0]!;
    assert.deepEqual([beat.damage, beat.atMs, step!.move.cooldownMs], [cm.damage, cm.windupMs, cm.periodMs], t.typeId);
    assert.equal(beat.reach, t.bodyRadius + cm.area.reach, "พื้นที่โดน = ตัว + ระยะยื่น");
    if (cm.area.shape === "cone") {
      assert.equal(step!.move.targeting, "cone");
      assert.ok(Math.abs(step!.move.spread! - (cm.area.angleDeg! * Math.PI) / 180) < 1e-12);
    } else {
      assert.equal(cm.area.shape, "line");
      assert.equal(step!.move.targeting, "rect");
      assert.equal(step!.move.width, cm.area.width);
    }
    // ระยะเริ่มท่าอยู่ในพื้นที่โดน: ผู้เล่นยืนนิ่งตอนมอนเริ่มง้างต้องโดน
    assert.ok(step!.triggerRange <= beat.reach + 16, `${t.typeId} เริ่มท่าในระยะที่ตีถึง`);
    assert.ok(step!.move.durationMs <= step!.move.cooldownMs);
  }
  for (const key of Object.values(YOUNGLEAF_MOVE_KEYS)) assert.ok(MOVES[key], key);
});

test("จุดเกิด: ชนิดละ 3 จุด 15 จุด ไม่ใช่สไลม์", () => {
  assert.equal(YOUNGLEAF_SITES.length, 15);
  for (const t of YOUNGLEAF_TYPES) assert.equal(YOUNGLEAF_SITES.filter((s) => s.typeId === t.typeId).length, 3, t.typeId);
});
