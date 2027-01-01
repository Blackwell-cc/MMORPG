import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ITEM } from "@upclass/shared/data/items.ts";
import { pickItemIcon } from "../src/art/ui/item-art.ts";
import {
  V97_AUTO_PANEL,
  V97_BAG_ICON,
  V97_EMPTY_SLOT,
  V97_GLADE,
  V97_POINTER,
  V97_SHOP_FILTER,
  V97_SHOP_ICON,
  V97_SIZES,
  V97_WALLET,
  V97_WALLET_CAP,
  v97ArtUrls,
  walletStyle,
  walletWidth,
} from "../src/art/ui/v97-art.ts";
import { V88_CATEGORIES, V88_EQUIP_SLOTS, V88_PANELS, V88_POPUP, V97_PANELS_NARROW } from "../src/logic/bag-v88.ts";
import { CATEGORIES } from "../src/logic/shop-cart.ts";

const art = (p: string) => fileURLToPath(new URL(`../public/art/v97/${p}`, import.meta.url));
const repoArt = (p: string) => fileURLToPath(new URL(`../../../art/proposals/bag-shop-v97/${p}`, import.meta.url));
const sha = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");

interface Asset {
  file: string;
  cell: number[];
  screenSize: number[];
  anchor: number[];
  sha256: string;
  status: string;
  category?: string;
  slot?: string;
  panelPosition?: number[];
  tip?: number[];
  stretchCenter?: number[];
  footAnchor?: number[];
  heroRect?: number[];
}
const manifest = JSON.parse(readFileSync(art("manifest.json"), "utf8")) as { id: string; status: string; scale: number; assets: Record<string, Asset> };
const source = JSON.parse(readFileSync(art("SOURCE.json"), "utf8")) as { source: { path: string }; approval: { manifestStatus: string }; files: { path: string; from: string; bytes: number; sha256: string }[] };

test("V97 files in the game are byte-exact copies of art/proposals/bag-shop-v97 and match the manifest sha256", () => {
  assert.equal(manifest.id, "bag-shop-v97");
  assert.equal(manifest.scale, 2);
  // manifest ยังเป็น proposal (เจ้าของขอใส่ 14 ธ.ค.) · บันทึกสถานะไว้ใน SOURCE.json ตรงกับไฟล์
  assert.equal(source.approval.manifestStatus, manifest.status);
  assert.equal(source.source.path, "art/proposals/bag-shop-v97/");
  const pngs = readdirSync(art("")).filter((f) => f.endsWith(".png")).sort();
  assert.deepEqual(pngs, Object.values(manifest.assets).map((a) => a.file).sort(), "every manifest PNG copied, nothing extra");
  assert.equal(pngs.length, 31);
  for (const f of source.files) {
    const buf = readFileSync(art(f.path));
    assert.equal(buf.length, f.bytes, f.path);
    assert.equal(sha(buf), f.sha256, f.path);
    assert.equal(f.from, `art/proposals/bag-shop-v97/${f.path}`);
    assert.ok(buf.equals(readFileSync(repoArt(f.path))), `${f.path} identical to the repo art`);
  }
  for (const [id, a] of Object.entries(manifest.assets)) {
    const buf = readFileSync(art(a.file));
    assert.equal(sha(buf), a.sha256, `${id} sha256`);
    assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], a.cell, `${id} PNG size = cell`);
    assert.deepEqual(a.cell, a.screenSize.map((v) => v * 2), `${id} 2x`);
    assert.deepEqual(a.anchor, [0, 0], `${id} top-left anchor`);
  }
});

test("V97 sizes, icons and slot positions equal the manifest", () => {
  assert.deepEqual(Object.keys(V97_SIZES).sort(), Object.keys(manifest.assets).sort());
  for (const [id, size] of Object.entries(V97_SIZES)) assert.deepEqual(size, manifest.assets[id]!.screenSize, id);
  assert.equal(v97ArtUrls().length, 31);
  // หมวดเดิมตาม manifest V97 และแฟชั่นใช้ภาพไม้แขวนที่เพิ่มภายหลัง
  assert.deepEqual(V88_CATEGORIES, ["all", "weapon", "gear", "fashion", "use", "refine", "drop", "quest"]);
  for (const c of V88_CATEGORIES.filter(c => c !== "fashion")) assert.equal(manifest.assets[V97_BAG_ICON[c]]!.category, c, c);
  const hanger = readFileSync(new URL("../public/art/fashion/hanger.webp", import.meta.url));
  assert.equal(hanger.toString("ascii", 8, 12), "WEBP");
  // ตัวกรองร้าน 5 ชิ้น (all = กรวย) ตรงหมวดของร้าน
  for (const c of ["all", ...CATEGORIES] as const) assert.equal(manifest.assets[V97_SHOP_ICON[c]]!.category, c, c);
  assert.deepEqual(Object.keys(V97_SHOP_FILTER), ["all", ...CATEGORIES]);
  assert.deepEqual(Object.values(V97_SHOP_FILTER), [[34, 92], [132, 90], [230, 86], [324, 99], [431, 104]]);
  // ปุ่มไม่ทับกัน
  const spans = Object.values(V97_SHOP_FILTER);
  for (let i = 1; i < spans.length; i++) assert.ok(spans[i - 1]![0] + spans[i - 1]![1] <= spans[i]![0], `filter ${i} after ${i - 1}`);
  // ช่องอุปกรณ์ว่าง: ทุกรหัสช่องของ V88 มีภาพของตัวเอง ตำแหน่งตาม panelPosition
  assert.deepEqual(Object.keys(V97_EMPTY_SLOT).sort(), V88_EQUIP_SLOTS.map((s) => s.id).sort());
  for (const [slot, e] of Object.entries(V97_EMPTY_SLOT)) {
    const a = manifest.assets[e.id]!;
    assert.equal(a.slot, slot);
    assert.deepEqual(e.at, a.panelPosition, slot);
  }
  // ฉากหลังตัวละคร: Warrior ที่ heroRect · แท่น = footAnchor ÷ 2
  const glade = manifest.assets.glade!;
  assert.deepEqual(V97_GLADE.size, glade.screenSize);
  assert.deepEqual(V97_GLADE.hero, glade.heroRect);
  assert.deepEqual(V97_GLADE.foot, glade.footAnchor!.map((v) => v / 2));
  assert.deepEqual(V97_AUTO_PANEL.size, manifest.assets["auto-panel"]!.screenSize);
  assert.deepEqual(V97_AUTO_PANEL.at, [320, 146]);
});

test("V97 pointer sits arrowX − 12 and its tip touches the slot (popup gap = pointer height − overlap)", () => {
  const up = manifest.assets["pointer-up"]!;
  const down = manifest.assets["pointer-down"]!;
  assert.deepEqual([V97_POINTER.w, V97_POINTER.h], up.screenSize);
  assert.deepEqual(up.tip, [V97_POINTER.half * 2, 0], "pointer-up tip at the top centre");
  assert.deepEqual(down.tip, [V97_POINTER.half * 2, V97_POINTER.h * 2], "pointer-down tip at the bottom centre");
  assert.equal(V88_POPUP.arrow, V97_POINTER.h - V97_POINTER.overlap);
});

test("wallet: caps 40 each side, right edge fixed, width = max(base, ceil(text) + 58)", () => {
  for (const kind of ["shop", "bag"] as const) {
    const a = manifest.assets[V97_WALLET[kind].id]!;
    assert.equal(V97_WALLET[kind].base, a.screenSize[0]);
    assert.deepEqual(a.stretchCenter, [V97_WALLET_CAP, a.screenSize[0]! - V97_WALLET_CAP], `${kind} stretch only the middle`);
    const ws = walletStyle(kind);
    assert.match(ws.url, new RegExp(`/art/v97/${V97_WALLET[kind].id}\\.png"\\)$`));
    assert.equal(ws.base, `${a.screenSize[0]}px`, "caps drawn at the natural width");
    assert.equal(ws.cap, "40px");
  }
  assert.equal(V97_WALLET.shop.right, 875);
  assert.equal(V97_WALLET.bag.right, 522);
  // ตัวอย่างในสเปก (Prompt SemiBold 22): 137 → 97/126 · 1,248 → 113/126 · 999,999 → 147 · 9,999,999 → 168
  assert.equal(walletWidth("shop", 33.4), 97);
  assert.equal(walletWidth("bag", 33.4), 126);
  assert.equal(walletWidth("shop", 54.2), 113);
  assert.equal(walletWidth("bag", 54.2), 126);
  assert.equal(walletWidth("shop", 88.6), 147);
  assert.equal(walletWidth("bag", 88.6), 147);
  assert.equal(walletWidth("shop", 109.1), 168);
  assert.equal(walletWidth("bag", 109.1), 168);
  assert.equal(walletWidth("bag", Number.NaN), 126);
  // เพดาน 380 ของ N18 (ขอบขวาตรึง จึงต้องตัดที่ความกว้างที่วาง ไม่ใช่แค่ CSS)
  assert.equal(walletWidth("shop", 400), 380);
  assert.equal(walletWidth("bag", 322), 380);
  assert.equal(walletWidth("shop", 0), 97);
});

test("unknown-48/64 only for real items without art: never for art, coin or ids without item data", () => {
  assert.equal(pickItemIcon(ITEM.slimeJelly, 52, 64).kind, "art");
  assert.equal(pickItemIcon(ITEM.coin, 52, 64).kind, "coin");
  assert.equal(pickItemIcon("mat.not-real", 52, 64).kind, "fallback");
  assert.equal(pickItemIcon(undefined, 52, 64).kind, "fallback");
  // ไอเทมที่มีข้อมูลจริงแต่ยังไม่มีภาพ (จำลองด้วย known)
  const known = (id: string) => id === "use.potion-test";
  const big = pickItemIcon("use.potion-test", 52, 64, known);
  const small = pickItemIcon("use.potion-test", 44, 48, known);
  assert.equal(big.kind, "unknown");
  assert.equal(small.kind, "unknown");
  assert.match(big.kind === "unknown" ? big.url : "", /\/art\/v97\/unknown-64\.png$/);
  assert.match(small.kind === "unknown" ? small.url : "", /\/art\/v97\/unknown-48\.png$/);
  // ของที่มีภาพแล้วไม่ถูกแทนด้วยป้าย แม้ known จะบอกว่ามีข้อมูล
  assert.equal(pickItemIcon(ITEM.slimeJelly, 52, 64, () => true).kind, "art");
});

test("V97 narrow layout (kept for reference) left the menu corner free; G4.4 goes back to the V88 wide layout", () => {
  const n = V97_PANELS_NARROW;
  assert.ok(n.character[0] + n.character[2] < n.bag[0], "no overlap");
  assert.ok(n.bag[0] + n.bag[2] <= 1440 - 190, "V97: ≥ 190 layout units free on the right for the menu");
  // (G4.4 · แชมป์ 15 ธ.ค.) ค่าสเตตัสอยู่ครึ่งขวาของหน้าต่างตัวละคร ตาม V88-shield: กว้างเต็ม กระเป๋ากลับ x 822
  assert.deepEqual(V88_PANELS.character, [25.5, 21, 765.5, 766.5]);
  assert.deepEqual(V88_PANELS.bag, [822, 28.5, 592.5, 755]);
  const [cx, , cw] = V88_PANELS.character;
  const [bx, , bw] = V88_PANELS.bag;
  assert.ok(cx + cw < bx, "no overlap");
  assert.ok(bx + bw <= 1440, "inside the 1440 layout");
});

// (G9.80 ต่อ 4 · หัวหน้าสั่ง) วัดที่ 1.6 Mbps: ชุดนี้ (glade 699 KB) เริ่มตอนเมืองเปิดและยังโหลดใต้จอเข้าทุ่งจนวินาทีที่ 37.5
test("G9.80 cont. 4 pauseV97Art stops the set's images still loading under a map-change cover; loadV97Art loads them on with the same images; finished ones keep theirs", async () => {
  const g = globalThis as Record<string, unknown>;
  const prev = g.Image;
  class Img {
    src = "";
    decoding = "";
    complete = false;
    getAttribute(n: string) {
      return n === "src" && this.src ? this.src : null;
    }
    removeAttribute(n: string) {
      if (n === "src") this.src = "";
    }
  }
  g.Image = Img;
  try {
    const q = "pause";
    const m = await import(`../src/art/ui/v97-art.ts?case=${q}`);
    assert.equal(m.pauseV97Art(), false, "ยังไม่เริ่มโหลด = ไม่มีอะไรหยุด");
    const set = m.loadV97Art() as unknown as Img[];
    const urls = set.map((i) => i.src);
    assert.ok(urls.length > 10 && urls.every(Boolean));
    assert.ok(urls.some((u) => u.endsWith("glade.png")));
    set[0]!.complete = true;
    assert.equal(m.pauseV97Art(), true);
    assert.equal(set[0]!.src, urls[0], "โหลดเสร็จแล้ว = ไม่แตะ");
    assert.ok(set.slice(1).every((i) => i.getAttribute("src") === null), "ที่ยังโหลด = หยุด");
    assert.equal(m.loadV97Art(), set as unknown, "รูปชุดเดิม");
    assert.deepEqual(set.map((i) => i.src), urls, "โหลดต่อครบทุกรูป");
  } finally {
    g.Image = prev;
  }
});
