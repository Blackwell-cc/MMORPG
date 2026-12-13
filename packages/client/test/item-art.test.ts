import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { ITEM_ART_FILES, itemUiArtUrls, itemWorldArt, pickItemIcon } from "../src/art/ui/item-art.ts";

const art = (p: string) => fileURLToPath(new URL(`../public/art/v93/items/${p}`, import.meta.url));
const manifest = JSON.parse(readFileSync(art("manifest.json"), "utf8")) as {
  status: string;
  itemTypeIds: Record<string, string>;
  items: { id: string; itemTypeId?: string; file: string; status: string; sha256: string; variants?: { file: string; uiSize: number[]; sha256: string; status: string }[] }[];
};

test("V93 files in the game are byte-exact copies of the approved manifest (sha256)", () => {
  assert.equal(manifest.status, "approved");
  const src = JSON.parse(readFileSync(art("SOURCE.json"), "utf8")) as { files: { path: string; bytes: number; sha256: string }[]; replaces: { file: string }; notCopied: { id: string }[] };
  for (const f of src.files) {
    const buf = readFileSync(art(f.path));
    assert.equal(buf.length, f.bytes, f.path);
    assert.equal(createHash("sha256").update(buf).digest("hex"), f.sha256, f.path);
  }
  for (const [itemTypeId, a] of Object.entries(ITEM_ART_FILES)) {
    const entry = manifest.items.find((i) => i.id === manifest.itemTypeIds[itemTypeId]);
    assert.ok(entry, itemTypeId);
    assert.equal(entry.itemTypeId, itemTypeId);
    assert.equal(entry.status, "approved");
    assert.equal(entry.file, a.world);
    const sha = (p: string) => createHash("sha256").update(readFileSync(art(p))).digest("hex");
    assert.equal(sha(a.world), entry.sha256);
    for (const [file, size] of [[a.ui48, 48], [a.ui64, 64]] as const) {
      const v: { uiSize: number[]; sha256: string; status: string } | undefined = entry.variants?.find((x) => x.file === file);
      assert.ok(v, file);
      assert.deepEqual(v.uiSize, [size, size]);
      assert.equal(v.status, "approved");
      assert.equal(sha(file), v.sha256, file);
    }
  }
  // ภาพที่ยังไม่มีรหัสไอเทมไม่ถูกคัดเข้าเกม
  assert.ok(src.notCopied.length >= 20);
  for (const n of src.notCopied) assert.equal(existsSync(art(`png/${n.id}.png`)), false, n.id);
  assert.match(src.replaces.file, /v86\/shop\/slime-jelly\.png$/);
});

test("V93 copies in the game are byte-identical to art/final/items-v93 on main (no hand edits)", () => {
  const repoArt = (p: string) => fileURLToPath(new URL(`../../../art/final/items-v93/${p}`, import.meta.url));
  const src = JSON.parse(readFileSync(art("SOURCE.json"), "utf8")) as { source: { branch: string; path: string }; files: { path: string; from: string }[] };
  assert.equal(src.source.branch, "main");
  assert.equal(src.source.path, "art/final/items-v93/");
  for (const f of src.files) {
    assert.equal(f.from, `art/final/items-v93/${f.path}`);
    assert.ok(readFileSync(art(f.path)).equals(readFileSync(repoArt(f.path))), f.path);
  }
});

test("only real item ids are wired: every mapped id exists in ITEM_TYPES and is not the coin", () => {
  for (const id of Object.keys(ITEM_ART_FILES)) {
    assert.ok(ITEM_TYPES[id], id);
    assert.notEqual(id, ITEM.coin);
  }
  assert.deepEqual(Object.keys(ITEM_ART_FILES), Object.keys(manifest.itemTypeIds).filter((id) => ITEM_TYPES[id]));
});

test("icon pick: jelly uses V93 48 on cards and 64 in bag slots, coin keeps the coin art, unknown ids get the neutral fallback", () => {
  const card = pickItemIcon(ITEM.slimeJelly, 48, 48);
  const slot = pickItemIcon(ITEM.slimeJelly, 40, 64);
  assert.equal(card.kind, "art");
  assert.equal(slot.kind, "art");
  assert.match(card.kind === "art" ? card.url : "", /v93\/items\/ui\/jelly-48@2x\.png$/);
  assert.match(slot.kind === "art" ? slot.url : "", /v93\/items\/ui\/jelly-64@2x\.png$/);
  assert.match((pickItemIcon(ITEM.slimeJelly, 64) as { url: string }).url, /jelly-64/);
  assert.match((pickItemIcon(ITEM.slimeJelly, 40) as { url: string }).url, /jelly-48/);
  assert.deepEqual(pickItemIcon(ITEM.coin, 48), { kind: "coin" });
  for (const unknown of ["mat.unknown", "", undefined, "equip.traveler-sword"]) assert.deepEqual(pickItemIcon(unknown, 48), { kind: "fallback" });
});

test("world drop art: jelly uses png/jelly.png with its measured content ratio; others have none", () => {
  const w = itemWorldArt(ITEM.slimeJelly);
  assert.ok(w);
  assert.match(w.url, /v93\/items\/png\/jelly\.png$/);
  assert.equal(w.content, 208 / 256);
  assert.equal(itemWorldArt(ITEM.coin), undefined);
  assert.equal(itemWorldArt("mat.unknown"), undefined);
  for (const u of itemUiArtUrls()) assert.ok(existsSync(art(u.replace(/^.*\/v93\/items\//, ""))), u);
});
