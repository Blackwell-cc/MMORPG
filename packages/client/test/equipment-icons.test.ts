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
  "hat.leather-cap": ["ผ้าคาดหัวใบโอ๊ก", "oak-headband"],
  "top.traveler-outfit": ["เสื้อนักเดินทาง", "traveler-outfit"],
  "bottom.traveler-pants": ["กางเกงนักเดินทาง", "traveler-pants"],
};
const outfitRoot = new URL("../../../art/final/outfit03/", import.meta.url);
const outfit = JSON.parse(readFileSync(new URL("manifest.json", outfitRoot), "utf8")) as {
  status: string;
  files: { file: string; role: string; sha256: string; dimensions: number[] }[];
};

function checkOutfitFile(key: string, role: "icon" | "layer") {
  const file = key + ".png";
  const entry = outfit.files.find((item) => item.file === file);
  assert.ok(entry, file);
  assert.equal(entry.role, role, file);
  const master = readFileSync(new URL(file, outfitRoot));
  assert.equal(createHash("sha256").update(master).digest("hex"), entry.sha256, file);
  assert.deepEqual([master.readUInt32BE(16), master.readUInt32BE(20)], entry.dimensions, file);
  assert.ok(master.equals(readFileSync(new URL("../public/art/outfit03/" + file, import.meta.url))), file);
}

const manifestPath = fileURLToPath(new URL("../../../art/final/items-v93/manifest.json", import.meta.url));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { items: { id: string; label: string; status: string; sha256: string; cell: number[] }[] };

test("(อุปกรณ์ ขั้น B) ไอคอน 17 ชิ้น: ไบต์ตรง manifest (sha256) ขนาดตาม manifest ชื่อไทยตรง label · เลือกด้วยรหัสไอเทมจริง", () => {
  assert.equal(EQUIPMENT_ITEM_IDS.length, 17);
  for (const type of EQUIPMENT_ITEM_IDS) {
    const id = equipmentIconFile(type);
    const selected = approved[type];
    if (selected) {
      const [name, source] = selected;
      const url = "/art/outfit03/" + id + ".png";
      assert.equal(ITEM_TYPES[type]?.name, name);
      for (const size of [48, 64]) assert.deepEqual(pickItemIcon(type, size), { kind: "art", url });
      assert.equal(id, source);
      checkOutfitFile(source, "icon");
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
  assert.equal(outfit.status, "approved");
  assert.equal(outfit.files.length, 7);
  for (const key of ["oakBand", "travelBody", "travelLegs", "travelAtlas"]) checkOutfitFile(key, "layer");
});
