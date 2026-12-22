// (G7.105 แชมป์ 22 ธ.ค. 2026) ดาบเริ่มต้นและโล่เริ่มต้นในฝั่งไคลเอนต์
// ภาพตัวละคร: สองชิ้นนี้ตั้งบิตมือหลักและมือรอง จึงวาดถือดาบและโล่ (ภาพดาบโล่พื้นฐานของโครง) ไม่ใช่มือเปล่า
// ภาพถือแบบ starterSword.png / starterShield.png ของ Codex ยังไม่ผูกในโลก (ตัวโหลดภาพ Novice ข้ามสองไฟล์นี้) ดู G7.105
// ไอคอน: ภาพ Novice B ชิ้นเดิม ส่งออกพื้นโปร่งใสสำหรับกระเป๋า/หน้า C
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { gearBonusOf } from "@upclass/shared/data/training.ts";
import { lookBits, hasMain, hasOff } from "../src/logic/warrior-look.ts";
import { EXTRA_ITEM_ICONS, ICONS_PENDING, pickItemIcon, itemWorldArt } from "../src/art/ui/item-art.ts";
import { TH } from "../src/logic/text-th.ts";

const SWORD = ITEM.starterSword, SHIELD = ITEM.starterShield;

test("G7.105 ข้อมูล: ชื่อไทย เลเวล 1 ช่องมือหลักและมือรอง ค่าพลัง 0 ไม่มีราคาขาย (ขายไม่ได้)", () => {
  assert.equal(ITEM_TYPES[SWORD]?.name, "ดาบเริ่มต้น");
  assert.equal(ITEM_TYPES[SHIELD]?.name, "โล่เริ่มต้น");
  assert.deepEqual([equipmentOf(SWORD)?.slot, equipmentOf(SWORD)?.hand, equipmentOf(SWORD)?.minLevel], ["right-hand", "sword", 1]);
  assert.deepEqual([equipmentOf(SHIELD)?.slot, equipmentOf(SHIELD)?.hand, equipmentOf(SHIELD)?.minLevel], ["left-hand", "shield", 1]);
  assert.equal(gearBonusOf(SWORD), undefined);
  assert.equal(gearBonusOf(SHIELD), undefined);
  assert.equal(sellPriceOf(SWORD), undefined);
  assert.equal(sellPriceOf(SHIELD), undefined);
});

test("G7.105 ภาพตัวละคร: สวมดาบและโล่เริ่มต้น = ถือดาบและโล่ · ไม่สวม = มือเปล่า", () => {
  const armed = lookBits({ "right-hand": SWORD, "left-hand": SHIELD });
  assert.ok(hasMain(armed));
  assert.ok(hasOff(armed));
  const bare = lookBits({});
  assert.ok(!hasMain(bare) && !hasOff(bare));
});

test("G7.105 ไอคอน: ดาบโล่ Lv.1 ใช้ PNG โปร่งใส 256px จากต้นแบบที่สวมจริง", () => {
  const manifest = JSON.parse(readFileSync(new URL("../../../art/proposals/starter-icons-lv1/manifest.json", import.meta.url), "utf8"));
  const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  for (const id of [SWORD, SHIELD]) {
    assert.ok(!ICONS_PENDING.includes(id));
    const file = id.slice(id.indexOf(".") + 1);
    const url = `/art/novice-b-items/${file}.png`;
    assert.equal(EXTRA_ITEM_ICONS[id], url);
    for (const size of [40, 48, 64]) assert.deepEqual(pickItemIcon(id, size), {kind:"art", url});
    const record = manifest.icons.find((entry: {itemTypeId: string}) => entry.itemTypeId === id);
    assert.ok(record, id);
    const png = readFileSync(new URL(`../public/art/novice-b-items/${file}.png`, import.meta.url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20), png[25]], [256, 256, 6]);
    assert.equal(sha(png), record.outputSha256);
    assert.equal(sha(readFileSync(new URL("../../../" + record.source, import.meta.url))), record.sourceSha256);
    assert.deepEqual(itemWorldArt(id), {url, content: record.content});
  }
});

test("G7.105 ข้อความเมื่อถอดอาวุธไม่ได้", () => {
  assert.match(TH.equip.reasons["weapon-required"]!, /อาวุธ/);
});
