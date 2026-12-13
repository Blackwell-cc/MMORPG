import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { D2_BOARD, D2_COLORS, D2_CONFIRM, D2_PANELS, D2_SPRITES, D2_TYPE, d2ArtUrls, d2Fit } from "../src/art/ui/v86-art.ts";
import { ITEM_ART_FILES } from "../src/art/ui/item-art.ts";

const art = (p: string) => fileURLToPath(new URL(`../public/art/${p}`, import.meta.url));
const manifest = JSON.parse(readFileSync(art("v86/shop/manifest.json"), "utf8")) as {
  status: string;
  canvas: number[];
  referenceSize: number[];
  panels: Record<string, number[]>;
  colors: Record<string, string>;
  type: Record<string, unknown>;
  board: { sourceInsets: number[]; targetInsets: number[] };
  confirm: { sourceInsets: number[]; targetInsets: number[] };
  sprites: Record<string, { file: string; cell: number[]; worldWidth: number; worldHeight: number; slice?: number[]; anchor: number[]; status: string }>;
  assets: Record<string, string>;
};

test("D2 numbers in the game equal the approved manifest (layout, colours, type, insets, sprites)", () => {
  assert.equal(manifest.status, "approved");
  assert.deepEqual(manifest.canvas, [1440, 810]);
  assert.deepEqual(manifest.referenceSize, [1920, 1080]);
  assert.deepEqual(D2_PANELS, manifest.panels);
  assert.deepEqual(D2_COLORS, manifest.colors);
  assert.deepEqual(D2_TYPE, manifest.type);
  assert.deepEqual(D2_BOARD, manifest.board);
  assert.deepEqual(D2_CONFIRM, manifest.confirm);
  for (const [id, s] of Object.entries(D2_SPRITES)) {
    const m = manifest.sprites[id];
    assert.ok(m, id);
    assert.equal(m.status, "approved", id);
    assert.equal(s.file, m.file, id);
    assert.deepEqual(s.cell, m.cell, id);
    assert.deepEqual(s.size, [m.worldWidth, m.worldHeight], id);
    assert.deepEqual("slice" in s ? s.slice : undefined, m.slice, id);
    assert.deepEqual(m.anchor, [8, 8], `${id} anchor = 4-unit margin`);
    const png = readFileSync(art(`v86/shop/${m.file}`));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], m.cell, `${id} png size`);
  }
});

test("synced files are byte-exact with SOURCE.json; reused assets exist; jelly recorded as used under D2", () => {
  const src = JSON.parse(readFileSync(art("v86/shop/SOURCE.json"), "utf8")) as {
    files: { path: string; bytes: number; sha256: string }[];
    reused: Record<string, string>;
    jelly: { replacedBy: string; note: string };
    coin: { copied: boolean };
  };
  for (const f of src.files) {
    const buf = readFileSync(art(`v86/shop/${f.path}`));
    assert.equal(buf.length, f.bytes, f.path);
    assert.equal(createHash("sha256").update(buf).digest("hex"), f.sha256, f.path);
  }
  for (const id of Object.keys(D2_SPRITES)) assert.ok(src.files.some((f) => f.path === D2_SPRITES[id as keyof typeof D2_SPRITES].file), id);
  for (const p of Object.values(src.reused)) assert.ok(existsSync(fileURLToPath(new URL(`../../../${p}`, import.meta.url))), p);
  // รอบ 12: เยลลี่ V83 เลิกใช้ ไอคอนมาจากชุด V93
  assert.match(src.jelly.replacedBy, /v93/);
  assert.equal(existsSync(art("v86/shop/slime-jelly.png")), false);
  assert.equal(existsSync(art("v86/shop/coin.png")), src.coin.copied);
});

test("layout fits the screen: 1920x1080 = 4/3, 1366x768 ≈ 0.95, centred", () => {
  assert.deepEqual(d2Fit(1920, 1080), { scale: 4 / 3, x: 0, y: 0 });
  const f = d2Fit(1366, 768);
  assert.ok(Math.abs(f.scale - 768 / 810) < 1e-9);
  assert.equal(f.y, 0);
  assert.ok(f.x >= 0 && f.x <= 1);
});

test("preload list covers every D2 picture once and each file exists", () => {
  const urls = d2ArtUrls();
  assert.equal(new Set(urls).size, urls.length);
  // sprites + jelly + board + next/hover/pressed + crest + close
  assert.equal(urls.length, Object.keys(D2_SPRITES).length + Object.keys(ITEM_ART_FILES).length * 2 + 1 + 3 + 2);
  for (const url of urls) {
    const rel = url.replace(/^.*?\/art\//, "");
    assert.ok(existsSync(art(rel)), `missing ${rel}`);
  }
});
