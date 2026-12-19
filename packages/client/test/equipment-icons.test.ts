// ภาพเดิมใช้ manifest V93 ยกเว้น 3 ชิ้นชุด 03 ที่ตรวจจากต้นฉบับที่เจ้าของเลือก
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { EXTRA_ITEM_ICONS, equipmentIconFile, pickItemIcon } from "../src/art/ui/item-art.ts";

const approved: Record<string, [string, string]> = {
  "hat.leather-cap": ["ผ้าคาดหัวใบโอ๊ก", "oak-drop-icon/oak-headband"],
  "top.traveler-outfit": ["เสื้อนักเดินทาง", "trainee-drop-icons/traveler-outfit"],
  "bottom.traveler-pants": ["กางเกงนักเดินทาง", "trainee-drop-icons/traveler-pants"],
};
const manifestPath = fileURLToPath(new URL("../../../art/final/items-v93/manifest.json", import.meta.url));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { items: { id: string; label: string; status: string; sha256: string; cell: number[] }[] };

test("(อุปกรณ์ ขั้น B) ไอคอน 17 ชิ้น: ไบต์ตรง manifest (sha256) ขนาดตาม manifest ชื่อไทยตรง label · เลือกด้วยรหัสไอเทมจริง", () => {
  assert.equal(EQUIPMENT_ITEM_IDS.length, 25);
  for (const type of EQUIPMENT_ITEM_IDS) {
    const id = equipmentIconFile(type);
    if (EXTRA_ITEM_ICONS[type]?.includes("/art/bron/")) {
      const url = "/art/bron/" + id + ".png";
      assert.deepEqual(pickItemIcon(type, 48), {kind: "art", url});
      const bytes = readFileSync(new URL("../public" + url, import.meta.url));
      assert.ok(bytes.readUInt32BE(16) >= 128);
      continue;
    }
    const selected = approved[type];
    if (selected) {
      const [name, source] = selected;
      const url = "/art/outfit03/" + id + ".png";
      assert.equal(ITEM_TYPES[type]?.name, name);
      for (const size of [48, 64]) assert.deepEqual(pickItemIcon(type, size), { kind: "art", url });
      const icon = readFileSync(new URL("../public" + url, import.meta.url));
      assert.ok(icon.equals(readFileSync(new URL("../../../art/proposals/" + source + ".png", import.meta.url))));
      continue;
    }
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

test("outfit 03: each rig uses the approved transparent layers", () => {
  const sources = {
    oakBand: "trainee-headwear/oak",
    travelBody: "trainee-slots/body",
    travelLegs: "trainee-slots/legs",
    travelAtlas: "meadow-trailwear/03",
  };
  for (const [key, path] of Object.entries(sources)) {
    const png = readFileSync(new URL("../public/art/outfit03/" + key + ".png", import.meta.url));
    assert.ok(png.equals(readFileSync(new URL("../../../previews/" + path + ".png", import.meta.url))), key);
  }
});
