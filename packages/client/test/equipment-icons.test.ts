// ไอคอนอุปกรณ์ 17 ชิ้น (ขั้น B · 14 ธ.ค. 2026): ไฟล์ใน public ไบต์ตรงภาพที่อนุมัติใน art/final/items-v93 · ชื่อ = label ใน manifest
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { EXTRA_ITEM_ICONS, equipmentIconFile, pickItemIcon } from "../src/art/ui/item-art.ts";

const manifestPath = fileURLToPath(new URL("../../../art/final/items-v93/manifest.json", import.meta.url));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { items: { id: string; label: string; status: string; sha256: string; cell: number[] }[] };

test("(อุปกรณ์ ขั้น B) ไอคอน 17 ชิ้น: ไบต์ตรง manifest (sha256) ขนาดตาม manifest ชื่อไทยตรง label · เลือกด้วยรหัสไอเทมจริง", () => {
  assert.equal(EQUIPMENT_ITEM_IDS.length, 17);
  for (const type of EQUIPMENT_ITEM_IDS) {
    const id = equipmentIconFile(type);
    const item = manifest.items.find((i) => i.id === id);
    assert.ok(item, `${type} → ${id} ไม่มีใน manifest`);
    assert.equal(item.status, "approved", id);
    assert.equal(ITEM_TYPES[type]?.name, item.label, `${type} ชื่อต้องตรง label`);
    assert.deepEqual(pickItemIcon(type, 48), { kind: "art", url: EXTRA_ITEM_ICONS[type] });
    assert.ok(EXTRA_ITEM_ICONS[type]!.endsWith(`art/v93-extra/${id}.png`), type);
    const png = readFileSync(fileURLToPath(new URL(`../public/art/v93-extra/${id}.png`, import.meta.url)));
    assert.equal(createHash("sha256").update(png).digest("hex"), item.sha256, id);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], item.cell, id);
  }
});
