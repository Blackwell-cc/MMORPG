// ไอคอนดรอปทุ่งใบอ่อน (G6.23) · ภาพบนพื้นของยาและอุปกรณ์
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { ITEM, MEADOW_LOOT_ITEM_IDS } from "@upclass/shared/data/items.ts";
import { v88CategoryOf } from "../src/logic/bag-v88.ts";
import { EXTRA_ITEM_CONTENT, EXTRA_ITEM_ICONS, itemWorldArt, pickItemIcon } from "../src/art/ui/item-art.ts";
import { YOUNGLEAF_ICON_BASE, YOUNGLEAF_ICON_LABELS, youngleafArt } from "../src/art/ui/youngleaf-icons.ts";
// @ts-expect-error เครื่องมือ .mjs ไม่มีไฟล์ชนิดข้อมูล
import { contentHeight } from "../../../tools/sync-visual-youngleaf.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const pub = (p: string) => `${root}packages/client/public/${p}`;
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const types = (pairs: Record<string, string>) => Object.fromEntries(Object.entries(pairs).map(([id, name]) => [id, { itemTypeId: id, name, maxStack: 99 }]));

test("ครบ 26 ชื่อ: ภาพจริง 23 + ป้ายชั่วคราว 3 (ของที่ยังไม่มีภาพ)", () => {
  assert.equal(YOUNGLEAF_ICON_LABELS.length, 26);
  const t = types(Object.fromEntries(YOUNGLEAF_ICON_LABELS.map((l, i) => [`mat.x${i}`, l])));
  const arts = YOUNGLEAF_ICON_LABELS.map((_, i) => youngleafArt(`mat.x${i}`, t));
  assert.equal(arts.filter((a) => a && !a.temporary).length, 23);
  const temp = YOUNGLEAF_ICON_LABELS.filter((_, i) => arts[i]?.temporary);
  assert.deepEqual(temp.sort(), ["เปลือกลูกโอ๊ก", "เศษกระดองหิน", "เศษผ้าเก่า"].sort());
  for (const a of arts) assert.ok(a && a.content > 0.5 && a.content <= 1);
});

test("จับคู่ด้วยชื่อไทยในข้อมูลกลาง · รหัสหรือชื่อที่ไม่รู้จัก = ไม่มีภาพ", () => {
  const t = types({ "mat.hibiscus": "กลีบชบาแดง", "ring.amber": "แหวนอำพัน", "mat.other": "ของอื่น" });
  assert.equal(youngleafArt("mat.hibiscus", t)?.url, `${YOUNGLEAF_ICON_BASE}hibiscus.png`);
  assert.equal(youngleafArt("ring.amber", t)?.url, `${YOUNGLEAF_ICON_BASE}amber.png`);
  assert.equal(youngleafArt("mat.other", t), undefined);
  assert.equal(youngleafArt("mat.none", t), undefined);
  assert.equal(youngleafArt(undefined, t), undefined);
  // ชื่อที่ตรงกับคุณสมบัติของวัตถุ (toString) ไม่ทำให้พัง
  assert.equal(youngleafArt("toString", t), undefined);
  assert.ok(youngleafArt("mat.crab", types({ "mat.crab": "เศษกระดองหิน" }))?.url.startsWith("data:image/svg+xml"));
});

test("ไอเทมทุ่งใบอ่อน 26 รหัสของทีม ข มีภาพครบ (ป้ายชั่วคราว 3) · บนพื้นและในกระเป๋า · แท็บถูก", () => {
  assert.equal(MEADOW_LOOT_ITEM_IDS.length, 26);
  const temp = MEADOW_LOOT_ITEM_IDS.filter((id) => youngleafArt(id)?.temporary);
  assert.deepEqual([...temp].sort(), ["meadow.acorn-husk", "meadow.old-cloth", "meadow.shell-shard"]);
  for (const id of MEADOW_LOOT_ITEM_IDS) {
    const art = youngleafArt(id);
    assert.ok(art, id);
    assert.deepEqual(pickItemIcon(id, 64), { kind: "art", url: art.url }, id);
    assert.deepEqual(itemWorldArt(id), { url: art.url, content: art.content }, id);
    assert.equal(v88CategoryOf(id), id === "ring.amber" ? "gear" : "drop", id);
  }
  // รหัสตรงชื่อไฟล์ไอคอน (herb.hibiscus → hibiscus.png) ตามสัญญาทีม ข
  assert.equal(youngleafArt("herb.hibiscus")?.url, `${YOUNGLEAF_ICON_BASE}hibiscus.png`);
});

test("ไฟล์ภาพในเกมตรง sha256 ใน SOURCE.json ของเครื่องมือคัด", () => {
  const src = JSON.parse(readFileSync(`${root}packages/client/src/art/world/codex/youngleaf/SOURCE.json`, "utf8")) as { images: { served: string; sha256: string }[] };
  assert.equal(src.images.length, 24, "แผ่นภาพ 1 + ไอคอน 23");
  for (const i of src.images) {
    assert.ok(existsSync(pub(i.served)), i.served);
    assert.equal(sha(readFileSync(pub(i.served))), i.sha256, i.served);
  }
});

test("ยาและอุปกรณ์มีภาพบนพื้น (เดิมตกเป็นวุ้น) · สัดส่วนความสูงตรงไฟล์จริง", () => {
  for (const [id, url] of Object.entries(EXTRA_ITEM_ICONS)) {
    const file = url.slice(url.lastIndexOf("/") + 1, -4);
    const measured = contentHeight(readFileSync(pub(`art/v93-extra/${file}.png`)));
    assert.equal(EXTRA_ITEM_CONTENT[file], measured, file);
    assert.deepEqual(itemWorldArt(id), { url, content: measured }, id);
  }
  assert.ok(itemWorldArt(ITEM.slimeJelly)?.url.endsWith("png/jelly.png"));
  assert.equal(itemWorldArt("mat.unknown"), undefined);
  assert.equal(pickItemIcon("mat.unknown", 64).kind, "fallback");
});
