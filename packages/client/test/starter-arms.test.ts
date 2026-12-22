// (G7.105 แชมป์ 22 ธ.ค. 2026) ดาบเริ่มต้นและโล่เริ่มต้นในฝั่งไคลเอนต์
// ภาพตัวละคร: สองชิ้นนี้ตั้งบิตมือหลักและมือรอง จึงวาดถือดาบและโล่ (ภาพดาบโล่พื้นฐานของโครง) ไม่ใช่มือเปล่า
// ภาพถือแบบ starterSword.png / starterShield.png ของ Codex ยังไม่ผูกในโลก (ตัวโหลดภาพ Novice ข้ามสองไฟล์นี้) ดู G7.105
// ไอคอน (23 ธ.ค.): ใช้ภาพสองไฟล์นี้ของ Codex ตามที่รับแล้ว (parts.json) ไม่วาดใหม่ ช่องคงสัดส่วนและย่อให้เท่าดาบฝึก
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { gearBonusOf } from "@upclass/shared/data/training.ts";
import { lookBits, hasMain, hasOff } from "../src/logic/warrior-look.ts";
import { EXTRA_ITEM_CONTENT, EXTRA_ITEM_ICONS, ICON_FIT, ICONS_PENDING, iconFitPadding, pickItemIcon } from "../src/art/ui/item-art.ts";
// @ts-expect-error เครื่องมือ .mjs ไม่มีไฟล์ชนิดข้อมูล (แบบเดียวกับ youngleaf-icons.test.ts)
import { contentHeight } from "../../../tools/sync-visual-youngleaf.mjs";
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

test("G7.105 ไอคอน: ภาพดาบโล่ของ Codex ตามที่รับแล้ว ไม่วาดใหม่ · ช่องคงสัดส่วน ขนาดเท่าดาบฝึก", () => {
  const dir = new URL("../public/art/novice-b-items/", import.meta.url);
  const parts = (JSON.parse(readFileSync(new URL("parts.json", dir), "utf8")) as { parts: { name: string; size: number[]; sha256: string }[] }).parts;
  const files = (JSON.parse(readFileSync(new URL("SOURCE.json", dir), "utf8")) as { files: { file: string; size: number[]; sha256: string }[] }).files;
  assert.deepEqual(ICONS_PENDING, [], "no badge left");
  for (const [id, name] of [[SWORD, "starterSword"], [SHIELD, "starterShield"]] as const) {
    const url = "/art/novice-b-items/" + name + ".png";
    assert.equal(EXTRA_ITEM_ICONS[id], url);
    for (const size of [40, 48, 64]) assert.deepEqual(pickItemIcon(id, size), { kind: "art", url }, id);
    // The bytes are the part Codex recorded (parts.json and SOURCE.json), at its recorded size: not redrawn, not resized.
    const png = readFileSync(new URL(name + ".png", dir));
    const part = parts.find((p) => p.name === name)!;
    assert.equal(createHash("sha256").update(png).digest("hex"), part.sha256, name);
    assert.deepEqual(files.find((f) => f.file === name + ".png"), { file: name + ".png", size: part.size, sha256: part.sha256 });
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], part.size, name);
    assert.notEqual(part.size[0], part.size[1], "not square: the slot must keep the proportions (object-fit: contain)");
    // Tight crop: the picture touches the edges, so the slot adds the margin other icons have in their own file.
    assert.equal(contentHeight(png), 1);
    assert.equal(EXTRA_ITEM_CONTENT[name], 1);
  }
  // The margin is the training sword's own: its picture fills 0.84 of its icon (longer side = height).
  const training = contentHeight(readFileSync(new URL("../bron/training-sword.png", dir)));
  assert.equal(training, 0.84);
  assert.deepEqual(ICON_FIT, { [SWORD]: training, [SHIELD]: training });
  assert.equal(iconFitPadding(SWORD, 48), 3.84, "bag slot 48 px: 40.32 px picture");
  assert.equal(iconFitPadding(SHIELD, 52), 4.16, "character window 52 px");
  assert.equal(iconFitPadding("weapon.training-sword", 48), 0, "every other icon unchanged");
  assert.equal(iconFitPadding(undefined, 48), 0);
});

test("G7.105 ข้อความเมื่อถอดอาวุธไม่ได้", () => {
  assert.match(TH.equip.reasons["weapon-required"]!, /อาวุธ/);
});
