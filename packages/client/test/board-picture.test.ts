// (G9.80 ต่อ · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) กรอบกระดาน quest-board.png รอเหมือนภาพแผนที่ทั้งแมพ
// ที่มา: วัดที่ 1.6 Mbps กระเป๋าและร้านโหลดกรอบนี้ (1.1 MB) ล่วงหน้าตั้งแต่สร้างฉาก เริ่ม 41.7 จบ 69.2 วินาที แย่งเน็ตของในจอที่จอแรกรอ
// กติกา: เปิดหน้าต่างก่อนกรอบมา = เริ่มโหลดทันที และหน้าต่างต้องไม่ดูพัง (กรอบสำรองผังเดียวกัน)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

class FakeImage {
  static made: FakeImage[] = [];
  src = "";
  decoding = "";
  onload?: () => void;
  constructor() {
    FakeImage.made.push(this);
  }
  decode() {
    return Promise.resolve();
  }
  /** แอตทริบิวต์ src (ว่าง = ไม่มี) เหมือน <img> จริง */
  getAttribute(name: string) {
    return name === "src" && this.src ? this.src : null;
  }
}

/** หน้าเว็บปลอม: คลาสบน <html> สไตล์ที่เพิ่ม และตัวฟังเหตุการณ์ของ document */
function page() {
  const classes = new Set<string>();
  const listeners: { type: string; fn: (e: unknown) => void }[] = [];
  const styles: { id: string; textContent: string }[] = [];
  const doc = {
    documentElement: { classList: { add: (c: string) => void classes.add(c), remove: (c: string) => void classes.delete(c) } },
    head: { append: (n: { id: string; textContent: string }) => void styles.push(n) },
    createElement: () => ({ id: "", textContent: "" }),
    addEventListener: (type: string, fn: (e: unknown) => void) => void listeners.push({ type, fn }),
  };
  return { classes, listeners, styles, doc };
}

/** โหลดโมดูลใหม่ทุกครั้ง (สถานะอยู่ในโมดูล) บนหน้าเว็บปลอม */
async function fresh(name: string) {
  const g = globalThis as Record<string, unknown>;
  const prev = { document: g.document, Image: g.Image };
  const p = page();
  g.document = p.doc;
  g.Image = FakeImage;
  FakeImage.made = [];
  const m = await import(`../src/art/ui/board-picture.ts?case=${name}`);
  return { m, p, restore: () => Object.assign(g, prev) };
}

test("G9.80 board picture: a window opened before the board is released starts it at once, shows the stand-in frame meanwhile, and swaps to the real picture once decoded", async () => {
  const { m, p, restore } = await fresh("need");
  try {
    assert.equal(m.BOARD_URL, "/art/v71/quest/quest-board.png");
    m.holdBoardPicture(true);
    assert.equal(FakeImage.made.length, 0, "จอเพิ่งเปิด รอบจอยังโหลด: ไม่โหลดกรอบ");
    assert.ok(p.classes.has(m.BOARD_WAIT_CLASS), "ระหว่างรอ: หน้าต่างใช้กรอบสำรอง");
    assert.equal(p.styles.length, 1);
    // กรอบของหน้าต่างขึ้นจอ (กระดานภารกิจ AUTO คลัง ร้าน กระเป๋า ...) = animation ของกรอบสำรองเริ่ม
    const start = p.listeners.find((l) => l.type === "animationstart")!;
    start.fn({ animationName: "something-else" });
    assert.equal(FakeImage.made.length, 0, "animation อื่นไม่นับ");
    start.fn({ animationName: m.BOARD_NEED_ANIMATION });
    assert.equal(FakeImage.made.length, 1, "เปิดหน้าต่าง = เริ่มโหลดทันที แม้ยังรออยู่");
    assert.equal(FakeImage.made[0]!.src, m.BOARD_URL);
    m.holdBoardPicture(true);
    m.holdBoardPicture(false);
    m.needBoardPicture();
    assert.equal(FakeImage.made.length, 1, "เริ่มครั้งเดียว");
    assert.equal(m.boardPictureReady(), false);
    assert.ok(p.classes.has(m.BOARD_WAIT_CLASS), "ยังมาไม่ครบ: กรอบสำรองยังอยู่ (ไม่มีตัวหนังสือลอยไม่มีกรอบ)");
    FakeImage.made[0]!.onload!();
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(m.boardPictureReady(), true);
    assert.equal(p.classes.has(m.BOARD_WAIT_CLASS), false, "ถอดรหัสแล้ว: ใช้ภาพจริง");
  } finally {
    restore();
  }
});

test("G9.80 board picture: with no window opened it starts when the hold is released (files around the view in, or 10 s after the open)", async () => {
  const { m, restore } = await fresh("release");
  try {
    m.holdBoardPicture(true);
    m.holdBoardPicture(true);
    assert.equal(FakeImage.made.length, 0);
    m.holdBoardPicture(false);
    assert.equal(FakeImage.made.length, 1);
    assert.equal(m.boardPictureStarted(), true);
  } finally {
    restore();
  }
});

test("G9.80 cont. 2 other waiting pictures (the hat sheet) start once, together with the board picture's release", async () => {
  const { m, restore } = await fresh("later");
  try {
    let runs = 0;
    m.whenPicturesFree(() => runs++);
    m.holdBoardPicture(true);
    assert.equal(runs, 0, "จอแรกยังรอ");
    m.holdBoardPicture(false);
    assert.equal(runs, 1);
    m.holdBoardPicture(true); // จอเปลี่ยนแมพขึ้นอีก: ที่เริ่มแล้วไม่ยกเลิก ไม่เริ่มซ้ำ
    m.holdBoardPicture(false);
    assert.equal(runs, 1);
    m.whenPicturesFree(() => runs++); // ขอหลังปล่อยแล้ว = เริ่มทันที
    assert.equal(runs, 2);
  } finally {
    restore();
  }
});

test("G9.80 cont. 2 closed windows' pictures wait for the first view; a window opening starts them all at once; the hotbar's own icons start at once", async () => {
  const { m, restore } = await fresh("windows");
  try {
    const skill = m.windowPicture("/art/v109/skill-thrust.png");
    const portrait = m.windowPicture("/art/v81/npc/portraits/smith.webp");
    const dom = { src: "", decoding: "", getAttribute(this: { src: string }, n: string) { return n === "src" && this.src ? this.src : null; } } as unknown as HTMLImageElement;
    assert.equal(m.windowPicture("/art/v97/plus.png", dom), dom, "รูปในหน้าต่าง: คืนตัวเดิม");
    let hat = 0;
    m.whenPicturesFree(() => hat++);
    m.holdBoardPicture(true);
    assert.equal(skill.src, "", "จอแรกยังรอ: ยังไม่ขอไฟล์");
    assert.equal(m.heldPictures(), 3);
    m.startPicture(skill); // แถบลัดบนจอแรกวาดไอคอนนี้
    assert.equal(skill.src, "/art/v109/skill-thrust.png");
    assert.equal(portrait.src, "");
    m.startPicture(skill); // ซ้ำ = ไม่ทำอะไร
    m.needWindowPictures(); // เปิดหน้าต่างก่อนปล่อย
    assert.equal(portrait.src, "/art/v81/npc/portraits/smith.webp");
    assert.equal(dom.src, "/art/v97/plus.png");
    assert.equal(hat, 1, "ของที่รออื่น ๆ เริ่มด้วย");
    assert.equal(m.boardPictureStarted(), true, "กรอบกระดานเริ่มด้วย");
    assert.equal(m.heldPictures(), 0);
    assert.equal(m.windowPicture("/art/v97/minus.png").src, "/art/v97/minus.png", "ปล่อยแล้ว = ขอทันที");
  } finally {
    restore();
  }
  const later = await fresh("windows-release");
  try {
    const icon = later.m.windowPicture("/art/v109/btn-primary.png");
    later.m.holdBoardPicture(true);
    assert.equal(icon.src, "");
    later.m.holdBoardPicture(false); // ภาพในจอแรกและรอบจอครบ
    assert.equal(icon.src, "/art/v109/btn-primary.png");
  } finally {
    later.restore();
  }
});

test("G9.80 cont. 2 the bag, shop and skill window build their pictures held; opening starts them; the hotbar's skill icons still start at once", () => {
  const bag = src("ui/bag-v88.ts");
  const shop = src("ui/shop-d2.ts");
  const skill = src("ui/skill-window.ts");
  assert.match(bag, /function preloadImage\(url: string\): HTMLImageElement \{[^}]*return windowPicture\(url\);/);
  assert.match(bag, /open\(key: PanelKey = "bag"\): void \{\s*if \(this\.isShown\(key\)\) return;\s*needWindowPictures\(\);/);
  assert.match(bag, /whenPicturesFree\(\(\) => whenIdle\(/, "ภาพ v97 ทั้งชุดหลังจอแรก: รอภาพรอบจอด้วย");
  assert.match(shop, /PORTRAIT\.smith, PORTRAIT\.prim\]\.map\(\(url\) => windowPicture\(url\)\)/);
  assert.match(shop, /openShop\(view: ShopView, onClose\?: \(\) => void\): void \{\s*needWindowPictures\(\);/);
  assert.match(skill, /skillChrome\.map\(v109Art\)\]\.map\(\(url\) => windowPicture\(url\)\)/);
  assert.match(skill, /const image = windowPicture\(url, img\("", "skw-node-ico", btn, true\)\);/);
  assert.match(skill, /skillImage\(id: string\)[^{]*\{\s*const image = this\.images\.get\(id\);[\s\S]*?if \(image\) startPicture\(image\);/);
  assert.match(skill, /open\(archer = false\): void \{\s*if \(this\.opened\) return;\s*needWindowPictures\(\);/);
  // รูปที่ยังรอ (ไม่มี src) ไม่นับว่าหาย
  for (const s of [bag, shop]) assert.match(s, /filter\(\(i\) => i\.src && i\.complete && i\.naturalWidth === 0\)/);
  // HUD บนจอแรกไม่เปลี่ยน: แถบลัด รูปตัวละคร ปุ่มเมนู ไม่ใช้ windowPicture
  assert.doesNotMatch(src("art/hud/art-hud.ts"), /windowPicture/);
  // แผนที่ (สร้างพร้อมฉาก): ไอคอนรอ · เปิดแผนที่ = เริ่มทันที
  const map = src("ui/world-map.ts");
  assert.match(map, /function img\([^)]*\): HTMLImageElement \{[^}]*return windowPicture\(src, i\);/);
  assert.match(map, /open\(view: WorldMapView\): void \{\s*needWindowPictures\(\);/);
  // ร้านยา: ไอคอนสองแท็บรอ (ชื่อแท็บแสดงระหว่างรอ) · itemIcon แบบเดิมยังขอภาพทันที
  const prim = src("ui/prim-shop.ts");
  assert.match(prim, /itemIcon\(ITEM\.hpPotionM, this\.shopBtn, 28, "", undefined, true\);/);
  assert.match(prim, /itemIcon\(ITEM\.hibiscus, this\.brewBtn, 26, "", undefined, true\);/);
  assert.match(src("ui/item-icon.ts"), /node = held \? windowPicture\(pick\.url, img\("", `ui-item \$\{className\}`, parent, true\)\) : img\(pick\.url,/);
});

test("G9.80 cont. 3 a held picture whose src the window already set itself (the shop's portrait) is not overwritten at the release", async () => {
  const { m, restore } = await fresh("own-src");
  try {
    const portrait = m.windowPicture("/art/v86/shop/merchant.png", new FakeImage() as unknown as HTMLImageElement);
    const icon = m.windowPicture("/art/v97/shop-all.png", new FakeImage() as unknown as HTMLImageElement);
    m.holdBoardPicture(true);
    assert.equal(portrait.src, "");
    portrait.src = "/art/v81/npc/portraits/prim.webp"; // ร้านพริมใส่รูปของตัวเอง
    m.needWindowPictures();
    assert.equal(portrait.src, "/art/v81/npc/portraits/prim.webp", "ไม่ทับรูปที่หน้าต่างใส่เอง");
    assert.equal(icon.src, "/art/v97/shop-all.png", "รูปอื่นเริ่มตามปกติ");
  } finally {
    restore();
  }
});

test("G9.80 cont. 3 icons of closed windows built with a src at start are now held: shop and bag sprites, shop tabs, stat icons, skill-frame icons, the quest board's ledger", () => {
  const shop = src("ui/shop-d2.ts");
  assert.ok(shop.includes("const i = windowPicture(d2Art(id), img(\"\", `d2-abs ${className}`, parent, true));"), "const i = windowPicture(d2Art(id), img(\"\", `d2-abs ${classNa");
  assert.match(shop, /export function sprite\([^)]*\): HTMLImageElement \{\s*const s = D2_SPRITES\[id\];[^}]*windowPicture\(d2Art\(id\)/, "sprite() ทุกตัวรอ");
  assert.ok(shop.includes("windowPicture(v97Art(V97_SHOP_ICON[c]), img(\"\", \"d2-cat-img\", b, true))"), "windowPicture(v97Art(V97_SHOP_ICON[c]), img(\"\", \"d2-cat-img\"");
  const bag = src("ui/bag-v88.ts");
  assert.ok(bag.includes("windowPicture(v109Art(key), img(\"\", \"\", row, true));"), "windowPicture(v109Art(key), img(\"\", \"\", row, true));");
  const frame = src("ui/skill-frame.ts");
  assert.ok(frame.includes("windowPicture(v109Art(\"icon-skill-point\"), img(\"\", \"skw-star\", pill, true));"), "windowPicture(v109Art(\"icon-skill-point\"), img(\"\", \"skw-star");
  assert.ok(frame.includes("windowPicture(v109Art(icon), img(\"\", \"skw-info-icon\", box, true));"), "windowPicture(v109Art(icon), img(\"\", \"skw-info-icon\", box, t");
  const board = src("ui/town-panels.ts");
  assert.ok(board.includes("windowPicture(questArt(QUEST_UI.ledger), img(\"\", \"tboard-ledger\", head, true));"), "windowPicture(questArt(QUEST_UI.ledger), img(\"\", \"tboard-led");
  // ทุกหน้าต่างนี้มีกรอบกระดาน: กรอบขึ้นจอครั้งแรก = ปล่อยภาพที่รอทั้งหมด (needBoardPicture)
  for (const cls of [".d2-panel", ".tboard-frame"]) assert.ok(src("art/ui/board-picture.ts").includes(`"${cls}"`), cls);
});

test("G9.80 board picture: the stand-in has the real picture's size and layout, so every window keeps its own slices and edge widths", () => {
  const png = readFileSync(new URL("../public/art/v71/quest/quest-board.png", import.meta.url));
  const size = [png.readUInt32BE(16), png.readUInt32BE(20)];
  return import("../src/art/ui/board-picture.ts").then((m) => {
    const svg = decodeURIComponent(/^url\("data:image\/svg\+xml,(.+)"\)$/.exec(m.boardStandIn())![1]!);
    assert.deepEqual([Number(/width='(\d+)'/.exec(svg)![1]), Number(/height='(\d+)'/.exec(svg)![1])], size, "ขนาดเท่าภาพจริง");
    const css = m.boardWaitCss();
    for (const s of m.BOARD_FRAMES) assert.ok(css.includes(`html.qb-wait ${s}:not([data-smooth="1"])::before`), s);
    for (const s of m.BOARD_OWN_FRAMES) assert.ok(css.includes(`html.qb-wait ${s}`), s);
    assert.match(css, /\{border-image-source:url\("data:image\/svg\+xml,[^"]+"\)!important;animation:qb-need 1ms\}/, "เปลี่ยนเฉพาะภาพ ไม่แตะค่าตัดขอบ/ความกว้าง");
    assert.match(css, /@keyframes qb-need\{/);
  });
});

test("G9.80 board picture: every window that draws quest-board.png is one of the frames the stand-in covers", () => {
  const frames: Record<string, RegExp> = {
    "ui/shop-d2.ts": /\.d2-panel::before\{[^}]*border-image:var\(--d2-board\)\}/,
    "ui/skill-frame.ts": /el\("section", "d2-panel skw-frame", stage\);[\s\S]{0,80}setProperty\("--d2-board", D2_BOARD_IMAGE\(\)\)/,
    "ui/bag-v88.ts": /\.v88-pop::before\{[^}]*border-image:var\(--v88-board\)\}/,
    "ui/auto-window.css": /\.au-sheet::before \{[^}]*border-image: var\(--au-board\)/,
    "ui/town-panels.ts": /"tboard-frame v71-skin"[\s\S]{0,120}setProperty\("--skin", borderImage\(questArt\(QUEST_UI\.board\)/,
    "ui/hud-windows.ts": /"tboard-frame hwin-frame v71-skin"[\s\S]{0,120}setProperty\("--skin", borderImage\(questArt\(QUEST_UI\.board\)/,
    "ui/storage-window.ts": /\.sta-panel\{[^}]*border-image:url\("\$\{board\}"\)/,
    "ui/class-choice.ts": /\.ccw-panel\{[^}]*border-image:url\("\$\{board\}"\)/,
  };
  for (const [file, re] of Object.entries(frames)) assert.match(src(file), re, file);
  assert.match(src("ui/town-panels.ts"), /\.v71-skin::before\{[^}]*border-image:var\(--skin\)\}/);
  // ไฟล์ใหม่ที่วาดกรอบนี้ต้องเพิ่มกล่องของมันใน BOARD_FRAMES / BOARD_OWN_FRAMES แล้วเพิ่มที่นี่
  const root = fileURLToPath(new URL("../src/", import.meta.url));
  const users: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|css)$/.test(name) && /quest-board\.png|QUEST_UI\.board\b|D2_BOARD_IMAGE|d2BoardImageScaled/.test(readFileSync(full, "utf8")))
        users.push(full.slice(root.length).replace(/\\/g, "/"));
    }
  };
  walk(root);
  const known = new Set([...Object.keys(frames), "art/ui/v71-art.ts", "art/ui/v86-art.ts", "art/ui/board-picture.ts", "scenes/FieldScene.ts", "ui/auto-window.ts"]);
  assert.deepEqual(users.filter((u) => !known.has(u)), [], "ไฟล์ที่ใช้กรอบกระดานแต่กรอบสำรองยังไม่ครอบคลุม");
});

test("G9.80 board picture: the bag and shop no longer preload it at start; the scene holds it with the whole-map picture; the shop's art check waits for it", () => {
  for (const file of ["ui/bag-v88.ts", "ui/shop-d2.ts"]) assert.match(src(file), /\[\.\.\.d2ArtUrls\(\)\.filter\(\(u\) => !laterPicture\(u\)\),/, file);
  assert.match(src("ui/shop-d2.ts"), /artReady: [^\n]*&& boardPictureReady\(\),/);
  assert.match(src("scenes/FieldScene.ts"), /holdMapPictures\(!picturesFree\);[\s\S]{0,200}holdBoardPicture\(!picturesFree\);/);
});
