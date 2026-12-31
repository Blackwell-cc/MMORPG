// (G9.80 ต่อ · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) กรอบกระดาน quest-board.png รอเหมือนภาพแผนที่ทั้งแมพ
// ที่มา: วัดที่ 1.6 Mbps กระเป๋าและร้านโหลดกรอบนี้ (1.1 MB) ล่วงหน้าตั้งแต่สร้างฉาก เริ่ม 41.7 จบ 69.2 วินาที แย่งเน็ตของในจอที่จอแรกรอ
// กติกา: เปิดหน้าต่างก่อนกรอบมา = เริ่มโหลดทันที และหน้าต่างต้องไม่ดูพัง (กรอบสำรองผังเดียวกัน)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

class FakeImage {
  static made: FakeImage[] = [];
  src = "";
  decoding = "";
  /** โหลดเสร็จแล้ว (finish) · <img> จริง: true เมื่อไบต์มาครบหรือโหลดพลาด */
  complete = false;
  /** อยู่บนจอ (ในหน้าต่างที่เปิดอยู่) */
  isConnected = false;
  onload?: (() => void) | null;
  private readonly heard = new Map<string, (() => void)[]>();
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
  removeAttribute(name: string) {
    if (name === "src") this.src = "";
  }
  addEventListener(type: string, fn: () => void) {
    this.heard.set(type, [...(this.heard.get(type) ?? []), fn]);
  }
  getClientRects() {
    return this.isConnected ? [{}] : [];
  }
  /** ไบต์มาครบ: complete + เหตุการณ์ load */
  finish() {
    this.complete = true;
    for (const fn of this.heard.get("load") ?? []) fn();
    this.onload?.();
  }
}

/** หน้าเว็บปลอม: คลาสบน <html> สไตล์ที่เพิ่ม และตัวฟังเหตุการณ์ของ document · frames = กล่องกรอบกระดานบนหน้า */
function page() {
  const classes = new Set<string>();
  const listeners: { type: string; fn: (e: unknown) => void }[] = [];
  const styles: { id: string; textContent: string }[] = [];
  const frames: { isConnected: boolean; getClientRects(): unknown[] }[] = [];
  const doc = {
    documentElement: { classList: { add: (c: string) => void classes.add(c), remove: (c: string) => void classes.delete(c) } },
    head: { append: (n: { id: string; textContent: string }) => void styles.push(n) },
    createElement: () => ({ id: "", textContent: "" }),
    addEventListener: (type: string, fn: (e: unknown) => void) => void listeners.push({ type, fn }),
    querySelectorAll: () => frames,
  };
  return { classes, listeners, styles, frames, doc };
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

test("G9.80 board picture: a window opened before the board is released starts it (G9.85: once that window's own pictures are in, here the next frame), shows the stand-in frame meanwhile, and swaps to the real picture once decoded", async () => {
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
    p.frames.push({ isConnected: true, getClientRects: () => [{}] }); // หน้าต่างที่ใช้กรอบนี้ขึ้นจอ
    start.fn({ animationName: m.BOARD_NEED_ANIMATION });
    assert.equal(FakeImage.made.length, 0, "(G9.85) เฟรมเดียวกับที่เปิด: หน้าต่างยังสร้างรูปของตัวเอง");
    m.holdBoardPicture(true);
    m.setLineBusy(false); // เฟรมถัดไป: ไม่มีรูปบนจอที่ยังโหลด
    assert.equal(FakeImage.made.length, 1, "เปิดหน้าต่าง = เริ่มโหลด แม้ยังรออยู่");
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
    m.holdBoardPicture(true); // จอเปลี่ยนแมพขึ้นอีก: ตัวที่เริ่มแล้วไม่เริ่มซ้ำเอง (G9.80 ต่อ 4: ตัวที่ต้องหยุดและเริ่มใหม่ลงทะเบียน onPicturesPaused)
    m.holdBoardPicture(false);
    assert.equal(runs, 1);
    m.whenPicturesFree(() => runs++); // ขอหลังปล่อยแล้ว = เริ่มทันที
    assert.equal(runs, 2);
  } finally {
    restore();
  }
});

test("G9.80 cont. 2 closed windows' pictures wait for the first view; a window opening starts its own (on screen) at once and the rest through the line; the hotbar's own icons start at once", async () => {
  const { m, restore } = await fresh("windows");
  try {
    const skill = m.windowPicture("/art/v109/skill-thrust.png");
    const portrait = m.windowPicture("/art/v81/npc/portraits/smith.webp");
    const dom = { src: "", decoding: "", isConnected: true, getClientRects: () => [{}], getAttribute(this: { src: string }, n: string) { return n === "src" && this.src ? this.src : null; } } as unknown as HTMLImageElement;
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
    assert.equal(dom.src, "/art/v97/plus.png", "(ต่อ 5 แก้ 2) ภาพบนจอของหน้าต่างที่เปิด = ทันที");
    assert.equal(portrait.src, "", "(G9.85) ที่เหลือรอรูปบนจอของหน้าต่าง");
    assert.equal(hat, 0);
    assert.equal(m.boardPictureStarted(), false, "(G9.85) กรอบกระดานรอด้วย");
    m.setLineBusy(false); // เฟรมถัดไป: plus.png ยังโหลด
    assert.equal(portrait.src, "");
    (dom as unknown as { complete: boolean }).complete = true; // plus.png มาแล้ว
    m.setLineBusy(false);
    assert.equal(portrait.src, "/art/v81/npc/portraits/smith.webp", "ที่เหลือเข้าคิว ช่องที่ 1");
    assert.equal(hat, 1, "ช่องที่ 2 (แผ่นหมวกปลอมจบทันที กรอบกระดานในคิวได้ช่องต่อ)");
    assert.equal(m.heldPictures(), 0);
    assert.equal(m.windowPicture("/art/v97/minus.png").src, "", "ปล่อยแล้วแต่ไม่อยู่บนจอ = รอช่อง");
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
  // (G9.100) ไอคอนในผังสร้างแบบยังไม่ขอ แล้วขอด้วย windowPicture เฉพาะผังของตัวละคร (askTree) หรือไอคอนของแถบลัด
  assert.match(skill, /const image = img\("", "skw-node-ico", btn, true\);/);
  assert.match(skill, /windowPicture\(url, image\);/);
  assert.match(skill, /skillImage\(id: string\)[^{]*\{\s*const image = this\.images\.get\(id\);[\s\S]*?if \(image\) \{\s*this\.askIcon\(id\);\s*startPicture\(image\);/, "(G9.100) ขอไอคอนนั้นก่อน (ผังที่ยังไม่ขอ)");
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
    m.setLineBusy(false); // เฟรมถัดไป (G9.85: ไม่มีรูปบนจอที่ยังโหลด = คิวเดินต่อ)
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

// (G9.80 ต่อ 4 · หัวหน้าสั่ง 23 ธ.ค.) วัดที่ 1.6 Mbps HTTP/2: เดินเข้าทุ่งหลังเมืองเปิด ภาพที่รอทั้งชุดเริ่ม 4.6 วินาทีก่อนได้ตั๋ว
// และยังโหลดใต้จอเปลี่ยนแมพ (กรอบกระดานถึง 45 วินาที ภาพแผนที่เมือง 43 แผ่นหมวก 64) จอทุ่งเปิด 79.7 วินาที
test("G9.80 cont. 4 a map-change cover (the hold comes back) sends released pictures still loading and off screen back to waiting; finished ones and ones on screen keep theirs; the board picture restarts; (cont. 5) the line starts again two at a time", async () => {
  const { m, restore } = await fresh("pause");
  try {
    let paused = 0;
    m.onPicturesPaused(() => paused++);
    const hidden = m.windowPicture("/art/v109/skill-thrust.png") as unknown as FakeImage;
    const done = m.windowPicture("/art/v97/plus.png") as unknown as FakeImage;
    const open = m.windowPicture("/art/v81/npc/portraits/smith.webp") as unknown as FakeImage;
    m.holdBoardPicture(true);
    m.holdBoardPicture(false); // เมืองเปิด รอบจอครบ: ปล่อย (ทีละ 2: hidden, done)
    assert.equal(hidden.src, "/art/v109/skill-thrust.png");
    assert.equal(open.src, "", "ช่องเต็ม: รอคิว");
    done.finish(); // ช่องว่าง: open เริ่ม
    assert.equal(open.src, "/art/v81/npc/portraits/smith.webp");
    open.isConnected = true; // หน้าต่างนี้เปิดอยู่บนจอ
    assert.equal(m.boardPictureStarted(), false, "กรอบกระดานอยู่ท้ายคิว");
    assert.equal(paused, 0);

    m.holdBoardPicture(true); // เดินเข้าประตูทุ่ง: จอเปลี่ยนแมพขึ้น
    assert.equal(paused, 1, "ผู้ใช้ที่ลงทะเบียนหยุดของตัวเอง");
    assert.equal(m.picturesFree(), false);
    assert.equal(hidden.getAttribute("src"), null, "ยังโหลดและไม่ได้อยู่บนจอ = หยุด");
    assert.equal(done.src, "/art/v97/plus.png", "โหลดเสร็จแล้ว = ไม่แตะ");
    assert.equal(open.src, "/art/v81/npc/portraits/smith.webp", "อยู่บนจอ = โหลดต่อ");
    assert.equal(m.linePictures(), 0, "ที่ยังไม่เริ่ม (กรอบกระดาน) กลับไปรอ");
    m.holdBoardPicture(true); // ทุกเฟรมใต้จอ: ไม่หยุดซ้ำ
    assert.equal(paused, 1);
    const late = m.windowPicture("/art/v97/minus.png") as unknown as FakeImage;
    assert.equal(late.src, "", "รูปที่สร้างระหว่างจอเปลี่ยนแมพรอ");

    m.holdBoardPicture(false); // ทุ่งเปิดแล้ว: ช่องเริ่มนับใหม่ (open ที่ยังโหลดจากรอบก่อนไม่นับ)
    assert.equal(hidden.src, "/art/v109/skill-thrust.png", "ที่หยุดไว้เริ่มใหม่");
    assert.equal(late.src, "/art/v97/minus.png");
    assert.equal(m.boardPictureStarted(), false);
    hidden.finish();
    assert.equal(m.boardPictureStarted(), true, "ช่องว่าง: กรอบกระดาน");
    assert.equal(FakeImage.made.filter((i) => i.src === m.BOARD_URL).length, 1);
  } finally {
    restore();
  }
});

const tick = () => new Promise((r) => setImmediate(r));

// (G9.80 ต่อ 5 · หัวหน้าสั่ง) วัดที่ 1.6 Mbps (HTTP/2): ปล่อยครบ 10 วินาทีหลังเมืองเปิดระหว่างเดิน = ~95 ไฟล์ + แผ่นหมวก ภาพแมพ กรอบกระดาน
// ขอพร้อมกัน ของบนทาง 6 ไฟล์ไม่เสร็จเลยจนถึงตั๋ว
test("G9.80 cont. 5 released pictures load two at a time (the next starts when one lands); the map picture's download goes to the head of the line; a window opening starts its own pictures at once and (G9.85) the board once they land", async () => {
  const { m, restore } = await fresh("line");
  try {
    assert.equal(m.LINE_SLOTS, 2);
    const pics = ["a", "b", "c", "d"].map((k) => m.windowPicture(`/art/v97/${k}.png`) as unknown as FakeImage);
    let hat = 0;
    m.whenPicturesFree(() => {
      hat++;
      return new Promise(() => {}); // แผ่นหมวก: ถือช่องจนโหลดเสร็จ
    });
    m.holdBoardPicture(true);
    m.holdBoardPicture(false);
    assert.deepEqual(pics.map((p) => !!p.src), [true, true, false, false], "2 ไฟล์แรก");
    assert.equal(m.linePictures(), 4, "c d แผ่นหมวก กรอบกระดาน");
    let asked = 0;
    const got = m.inLine(async () => {
      asked++;
      return "map";
    }, true);
    assert.equal(asked, 0, "ช่องเต็ม: รอ");
    pics[0]!.finish();
    assert.equal(asked, 1, "ภาพแมพต่อหัวคิว ได้ช่องแรกที่ว่าง");
    assert.equal(await got, "map");
    await tick();
    assert.equal(pics[2]!.src, "/art/v97/c.png", "ภาพแมพเสร็จ = ไฟล์ถัดไป");
    assert.equal(pics[3]!.src, "");
    assert.equal(hat, 0);
    pics[3]!.isConnected = true; // (ต่อ 5 แก้ 2) d อยู่ในหน้าต่างที่เปิด
    m.needWindowPictures(); // เปิดหน้าต่าง
    assert.equal(pics[3]!.src, "/art/v97/d.png", "ภาพบนจอเริ่มทันที");
    assert.equal(m.boardPictureStarted(), false, "(G9.85) กรอบกระดานรอภาพบนจอของหน้าต่าง");
    m.setLineBusy(false); // เฟรมถัดไป d ยังโหลด
    assert.equal(m.boardPictureStarted(), false);
    pics[3]!.finish();
    m.setLineBusy(false);
    assert.equal(m.boardPictureStarted(), true, "ภาพของหน้าต่างมาครบ = กรอบกระดานเริ่ม");
    assert.equal(hat, 0, "ที่เหลือยังอยู่ในคิว (b c ถือ 2 ช่อง)");
    assert.equal(m.linePictures(), 2, "แผ่นหมวก + งานกรอบกระดาน (เริ่มแล้ว จบทันทีเมื่อถึงคิว)");
  } finally {
    restore();
  }
});

// (G9.80 ต่อ 5 แก้ · หัวหน้าสั่ง) d8d1c389: ไอคอนที่หน้าต่างที่เปิดอยู่สร้างทีหลังรอช่อง แผ่นหมวกกับภาพแมพถือ 2 ช่องได้ 13 วินาทีที่ 1.6 Mbps
test("G9.80 cont. 5 fix: an icon an open window creates starts at once even while two big files hold both slots; one attached a moment later starts within 250 ms; a hidden window's icon still waits", async () => {
  const { m, restore } = await fresh("onscreen");
  let clock = 1000;
  Object.defineProperty(performance, "now", { value: () => clock, configurable: true, writable: true });
  try {
    for (let i = 0; i < 2; i++) m.whenPicturesFree(() => new Promise(() => {})); // แผ่นหมวก ภาพแมพ: ถือช่องนาน
    m.holdBoardPicture(true);
    m.holdBoardPicture(false);
    assert.equal(m.boardPictureStarted(), false, "2 ช่องเต็ม");
    m.setLineBusy(false); // ตรวจครั้งแรก
    const open = new FakeImage();
    open.isConnected = true; // ช่องในกระเป๋าที่เปิดอยู่
    m.windowPicture("/art/v100/items/potion.png", open as unknown as HTMLImageElement);
    assert.equal(open.src, "/art/v100/items/potion.png", "บนจอ = เริ่มทันที");
    const hidden = m.windowPicture("/art/v100/items/sword.png") as unknown as FakeImage;
    const later = m.windowPicture("/art/v100/items/shield.png") as unknown as FakeImage;
    assert.equal(hidden.src, "");
    assert.equal(later.src, "");
    later.isConnected = true; // ติดหน้าต่างที่เปิดอยู่ทีหลัง
    clock += 100;
    m.setLineBusy(false);
    assert.equal(later.src, "", "ยังไม่ถึงรอบตรวจ");
    clock += m.LINE_SCAN_MS;
    m.setLineBusy(false);
    assert.equal(later.src, "/art/v100/items/shield.png", "ภายในรอบตรวจ");
    assert.equal(hidden.src, "", "หน้าต่างที่ซ่อนอยู่ = รอช่อง");
    // กล่องแม่ที่ซ่อนอยู่ (display:none) = ไม่นับว่าบนจอ แม้รูปติดหน้าเว็บแล้ว
    const boxed = m.windowPicture("/art/v100/items/ring.png") as unknown as FakeImage & { parentElement?: unknown };
    boxed.isConnected = true;
    boxed.parentElement = { isConnected: true, getClientRects: () => [] };
    clock += m.LINE_SCAN_MS;
    m.setLineBusy(false);
    assert.equal(boxed.src, "", "กล่องแม่ซ่อน = รอ");
    assert.equal(m.linePictures(), 3, "sword ring กรอบกระดาน");
  } finally {
    delete (performance as unknown as { now?: unknown }).now;
    restore();
  }
});

/** กล่องหน้าต่างปลอม (ติดหน้าเว็บแล้ว แสดงเมื่อ shown) และรูปในกล่องนั้น */
type Box = { isConnected: boolean; shown: boolean; getClientRects(): object[] };
const box = (): Box => ({ isConnected: true, shown: false, getClientRects() { return this.shown ? [{}] : []; } });
function inBox(m: { windowPicture(url: string, img?: HTMLImageElement): HTMLImageElement }, url: string, parent: Box): FakeImage {
  const i = new FakeImage() as FakeImage & { parentElement?: Box };
  i.isConnected = true;
  i.parentElement = parent;
  m.windowPicture(url, i as unknown as HTMLImageElement);
  return i;
}
/** requestAnimationFrame ปลอม: เก็บไว้ เรียกเมื่อ frame() */
function frames() {
  const g = globalThis as Record<string, unknown>;
  const prev = g.requestAnimationFrame;
  const waiting: (() => void)[] = [];
  g.requestAnimationFrame = (f: () => void) => waiting.push(f);
  return { frame: () => { for (const f of waiting.splice(0)) f(); }, restore: () => { g.requestAnimationFrame = prev; } };
}

// (G9.80 ต่อ 5 แก้ 2 · หัวหน้าสั่ง) วัดที่ 1.6 Mbps: เปิดกระเป๋า 5 วินาทีหลังเมืองเปิด เริ่มทุกภาพที่รอ ~177 ไฟล์ ภาพเล็กของกระเป๋าเองมาครบ 10 วินาทีหลังคลิก
test("G9.80 cont. 5 fix 2: opening the bag starts its own pictures (once it shows, by the next frame) and (G9.85) the board once they land; the shop's and the world map's stay in line; switching window or tab starts that one's; closing leaves the rest in line and everything still loads", async () => {
  const { m, restore } = await fresh("open-bag");
  const f = frames();
  let clock = 1000;
  Object.defineProperty(performance, "now", { value: () => clock, configurable: true, writable: true });
  try {
    const bag = box(), shop = box(), map = box(), shopTab = box();
    const bagPics = ["bag-all", "bag-use", "empty-head"].map((k) => inBox(m, `/art/v97/${k}.png`, bag));
    const shopPics = ["shop-all", "shop-use"].map((k) => inBox(m, `/art/v97/${k}.png`, shop));
    const tabPic = inBox(m, "/art/v86/shop/tab.png", shopTab);
    const mapPics = ["compass", "landmark"].map((k) => inBox(m, `/art/v71/map/${k}.png`, map));
    let hat = 0;
    m.whenPicturesFree(() => {
      hat++;
      return new Promise(() => {});
    });
    m.holdBoardPicture(true);
    m.holdBoardPicture(false); // เมืองเปิด
    m.setLineBusy(true); // เดินอยู่ ชิ้นพื้นในจอยังขาด: คิวไม่เริ่มอะไรใหม่
    const started = (list: FakeImage[]) => list.filter((i) => i.src).length;
    const before = [...bagPics, ...shopPics, tabPic, ...mapPics].filter((i) => i.src);
    for (const i of before) i.finish(); // 2 ไฟล์แรกตอนปล่อย (ก่อนเดิน)
    // เปิดกระเป๋า: needWindowPictures มาก่อน root.hidden = false
    m.needWindowPictures();
    assert.equal(m.boardPictureStarted(), false, "(G9.85) กรอบกระดานรอภาพของกระเป๋า");
    bag.shown = true;
    f.frame(); // เฟรมถัดไป (ก่อนวาด)
    assert.equal(started(bagPics), 3, "ภาพของกระเป๋าบนจอเริ่มภายในเฟรมถัดไป");
    assert.equal(started(shopPics) + started(mapPics) + started([tabPic]) - before.filter((i) => !bagPics.includes(i)).length, 0, "ร้านและแผนที่โลกยังอยู่ในคิว");
    assert.equal(hat, 0);
    assert.equal(m.windowPicturesLoading(), true);
    clock += 16;
    m.setLineBusy(true);
    assert.equal(m.boardPictureStarted(), false, "ภาพของกระเป๋ายังโหลด");
    for (const i of bagPics) if (!i.complete) i.finish();
    clock += 16;
    m.setLineBusy(true);
    assert.equal(m.boardPictureStarted(), true, "ภาพของกระเป๋ามาครบ = กรอบกระดานเริ่ม");
    assert.equal(m.windowPicturesLoading(), false);
    // สลับไปหน้าต่างร้าน (ไม่เรียก needWindowPictures เช่นแท็บในหน้าต่างเดียวกัน): รอบตรวจ 250 มิลลิวินาที
    shop.shown = true;
    clock += m.LINE_SCAN_MS;
    m.setLineBusy(true);
    assert.equal(started(shopPics), 2, "หน้าต่างที่สลับมาเริ่มของตัวเอง");
    assert.equal(tabPic.src, "", "แท็บที่ยังซ่อน = รอ");
    shopTab.shown = true; // กดแท็บ
    clock += m.LINE_SCAN_MS;
    m.setLineBusy(true);
    assert.equal(tabPic.src, "/art/v86/shop/tab.png");
    // ปิดทุกหน้าต่าง: ที่เหลือยังอยู่ในคิว · ของในจอของแมพครบ = ทีละ 2 จนหมด
    bag.shown = shop.shown = shopTab.shown = false;
    assert.ok(m.linePictures() > 0);
    m.setLineBusy(false);
    for (let n = 0; n < 20 && m.linePictures() > 0; n++) {
      for (const i of FakeImage.made) if (i.src && !i.complete) i.finish();
      m.setLineBusy(false);
    }
    assert.equal(m.linePictures(), 0, "สุดท้ายโหลดครบทุกภาพ");
    assert.equal(started(mapPics), 2);
    assert.equal(hat, 1);
  } finally {
    delete (performance as unknown as { now?: unknown }).now;
    f.restore();
    restore();
  }
});

test("G9.80 cont. 5 fix 2: a window opened during the first screen starts its own pictures, while the rest give way to map files in view with no starving slot until the cover is gone", async () => {
  const { m, restore } = await fresh("open-under-cover");
  const f = frames();
  let clock = 1000;
  Object.defineProperty(performance, "now", { value: () => clock, configurable: true, writable: true });
  try {
    const bag = box();
    const own = inBox(m, "/art/v97/bag-all.png", bag);
    const other = m.windowPicture("/art/v86/shop/merchant.png") as unknown as FakeImage;
    m.holdBoardPicture(true); // จอแรก
    m.setLineBusy(true); // ชิ้นพื้นในจอยังมาไม่ครบ
    bag.shown = true;
    m.needWindowPictures(); // เปิดกระเป๋าระหว่างจอแรก
    assert.equal(own.src, "/art/v97/bag-all.png", "ของหน้าต่างที่เปิด = ทันที");
    assert.equal(other.src, "", "ที่เหลือรอไฟล์ในจอของแมพ");
    clock += 10_000;
    m.holdBoardPicture(true);
    m.setLineBusy(true);
    assert.equal(other.src, "", "จอยังขึ้นอยู่: ไม่มีช่องกันอด แม้รอเกิน 4 วินาที");
    m.holdBoardPicture(false); // จอเปิด
    m.setLineBusy(true);
    assert.equal(other.src, "/art/v86/shop/merchant.png", "จอเปิดแล้ว รอเกิน 4 วินาที = 1 ช่อง");
  } finally {
    delete (performance as unknown as { now?: unknown }).now;
    f.restore();
    restore();
  }
});

// (G9.85 · หัวหน้าสั่ง) วัดที่ 1.6 Mbps (ff6a282b): เปิดกระเป๋าที่มีของ 13 กอง ภาพเล็กของกระเป๋าครบ 9.7 วินาที ไอคอนไอเทม 11.1 วินาทีหลังคลิก
// กรอบกระดาน 1.14 MB กับ glade 700 kB เริ่มพร้อมไอคอนตอนคลิก แบ่งเน็ตกัน
test("G9.85 opening a window: its on-screen pictures go first; the board frame, the heavy ones (the character background) and the line wait until those land", async () => {
  const { m, restore } = await fresh("heavy");
  let clock = 1000;
  Object.defineProperty(performance, "now", { value: () => clock, configurable: true, writable: true });
  try {
    assert.equal(m.WINDOW_HEAVY_MS, 6000);
    let glade = 0;
    m.afterWindowPictures(() => glade++);
    assert.equal(glade, 1, "ไม่มีหน้าต่างรอ = ทันที");
    const slow: (() => void)[] = [];
    for (let k = 0; k < 2; k++) m.whenPicturesFree(() => new Promise<void>((r) => slow.push(r))); // แผ่นหมวก ภาพแมพ
    m.holdBoardPicture(true);
    m.holdBoardPicture(false); // เมืองเปิด: 2 ไฟล์ใหญ่ถือ 2 ช่อง กรอบกระดานรอในคิว
    m.setLineBusy(false);
    assert.equal(m.boardPictureStarted(), false);
    const bag = box();
    bag.shown = true;
    m.needWindowPictures(); // เปิดกระเป๋า
    const icons = ["hibiscus", "dew", "starter-shield"].map((k) => inBox(m, `/art/youngleaf/icons/${k}.png`, bag));
    m.afterWindowPictures(() => glade++);
    const queued = m.windowPicture("/art/v97/glade.png") as unknown as FakeImage; // ชุด V97 ที่ถือไว้ (loadV97Art(true))
    assert.ok(icons.every((i) => i.src), "ไอคอนบนจอ = ทันที");
    assert.equal(queued.src, "", "คิวรอ");
    assert.equal(glade, 1, "ฉากหลังรอ");
    assert.equal(m.boardPictureStarted(), false);
    for (const r of slow.splice(0)) r(); // 2 ไฟล์ใหญ่เสร็จระหว่างไอคอนโหลด
    await tick();
    clock += 3000;
    m.setLineBusy(false); // ชิ้นพื้นในจอครบ แต่ไอคอนยังโหลด
    assert.equal(queued.src, "", "คิวรอแม้ช่องว่างและแมพไม่ต้องใช้เน็ต");
    assert.equal(m.boardPictureStarted(), false, "กรอบกระดานในคิวก็รอ");
    assert.equal(glade, 1);
    icons[0]!.finish();
    icons[1]!.finish();
    m.setLineBusy(false);
    assert.equal(glade, 1, "ยังเหลือ 1 ไอคอน");
    icons[2]!.finish();
    m.setLineBusy(false);
    assert.equal(glade, 2, "ไอคอนครบ = ฉากหลังเริ่ม");
    assert.equal(m.boardPictureStarted(), true, "และกรอบกระดาน");
    assert.equal(queued.src, "/art/v97/glade.png", "และคิว");
    assert.equal(m.windowPicturesLoading(), false);
  } finally {
    delete (performance as unknown as { now?: unknown }).now;
    restore();
  }
});

test("G9.85 the heavy pictures wait 6 s at the most: an icon that never lands, a second window opened meanwhile (does not extend the wait), or no frames at all (the timer)", async () => {
  const g = globalThis as Record<string, unknown>;
  const prevTimeout = g.setTimeout;
  const timers: { fn: () => void; ms: number }[] = [];
  const { m, restore } = await fresh("heavy-cap");
  let clock = 1000;
  Object.defineProperty(performance, "now", { value: () => clock, configurable: true, writable: true });
  const busy = (mod: { whenPicturesFree(f: () => unknown): void }) => {
    for (let k = 0; k < 2; k++) mod.whenPicturesFree(() => new Promise(() => {})); // 2 ไฟล์ใหญ่ถือ 2 ช่อง: กรอบกระดานไม่ได้เริ่มตอนปล่อย
  };
  try {
    busy(m);
    m.holdBoardPicture(true);
    m.holdBoardPicture(false);
    assert.equal(m.boardPictureStarted(), false);
    const bag = box();
    bag.shown = true;
    m.needWindowPictures();
    inBox(m, "/art/youngleaf/icons/jelly-pearl.png", bag); // ไม่มาเลย
    let glade = 0;
    m.afterWindowPictures(() => glade++);
    clock += 4000;
    m.setLineBusy(false);
    const shop = box();
    shop.shown = true;
    m.needWindowPictures(); // เปิดร้านระหว่างรอ
    inBox(m, "/art/v86/shop/tab.png", shop);
    clock += 1999;
    m.setLineBusy(false);
    assert.equal(glade, 0);
    assert.equal(m.boardPictureStarted(), false);
    clock += 1;
    m.setLineBusy(false);
    assert.equal(glade, 1, "6 วินาทีนับจากเปิดครั้งแรก");
    assert.equal(m.boardPictureStarted(), true);
    assert.equal(m.windowPicturesLoading(), false);
  } finally {
    delete (performance as unknown as { now?: unknown }).now;
    restore();
  }
  // เฟรมไม่เดิน (แท็บซ่อน): ตัวจับเวลา
  g.setTimeout = (fn: () => void, ms: number) => {
    timers.push({ fn, ms });
    return { unref() {} };
  };
  const t = await fresh("heavy-timer");
  try {
    busy(t.m);
    t.m.holdBoardPicture(true);
    t.m.holdBoardPicture(false);
    const bag = box();
    bag.shown = true;
    t.m.needWindowPictures();
    inBox(t.m, "/art/youngleaf/icons/dew.png", bag);
    let glade = 0;
    t.m.afterWindowPictures(() => glade++);
    assert.deepEqual(timers.map((x) => x.ms), [6000]);
    assert.equal(t.m.boardPictureStarted(), false);
    timers[0]!.fn();
    assert.equal(glade, 1);
    assert.equal(t.m.boardPictureStarted(), true);
  } finally {
    g.setTimeout = prevTimeout;
    t.restore();
  }
});

test("G9.85 closing the window before its pictures land releases the wait at the next frame (nothing on screen to wait for)", async () => {
  const { m, restore } = await fresh("heavy-close");
  try {
    for (let k = 0; k < 2; k++) m.whenPicturesFree(() => new Promise(() => {}));
    m.holdBoardPicture(true);
    m.holdBoardPicture(false);
    const bag = box();
    bag.shown = true;
    m.needWindowPictures();
    inBox(m, "/art/youngleaf/icons/amber.png", bag);
    let glade = 0;
    m.afterWindowPictures(() => glade++);
    m.setLineBusy(false);
    assert.equal(glade, 0);
    assert.equal(m.boardPictureStarted(), false);
    bag.shown = false; // ปิดกระเป๋า
    m.setLineBusy(false);
    assert.equal(glade, 1);
    assert.equal(m.boardPictureStarted(), true);
  } finally {
    restore();
  }
});

test("G9.85 the bag sets the character background after its own pictures (afterWindowPictures), or at once when the V97 set already loaded it; the panel's grass colour shows meanwhile", () => {
  const bag = src("ui/bag-v88.ts");
  assert.doesNotMatch(bag, /panel\.style\.backgroundImage = `url\("\$\{v97Art\("glade"\)\}"\)`;/, "ไม่ตั้งตอนสร้างหน้าต่าง");
  assert.match(bag, /private showGlade\(\): void \{[\s\S]*?if \(this\.v97Art\.some\(\(i\) => i\.complete && i\.naturalWidth > 0 && i\.getAttribute\("src"\) === url\)\) return set\(\);\r?\n    afterWindowPictures\(set\);/);
  assert.match(bag, /this\.v97Art = loadV97Art\(true\);\r?\n      this\.root\.hidden = false;\r?\n      this\.showGlade\(\);/);
  assert.match(bag, /\.v88-hero-panel\{[^}]*background:\$\{C\.grass\}/, "สีพื้นใต้ภาพ");
});

// (G9.85) วัดที่ 1.6 Mbps (5280435c): ตัววาดแผงด้วย canvas ขอ quest-board.png เองด้วย new Image() 0.06 วินาทีหลังคลิกกระเป๋า
test("G9.85 the canvas panel painter (panel-surface: bag, shop, skill window) loads the board frame only after the window's own pictures, like the hub's copy", () => {
  const ps = src("ui/panel-surface.ts").replace(/\r\n/g, "\n");
  assert.match(ps, /import \{ afterWindowPictures, laterPicture \} from "\.\.\/art\/ui\/board-picture\.ts";/);
  assert.match(ps, /textures\.set\(src, laterPicture\(src\) \? new Promise<void>\(\(go\)=>afterWindowPictures\(go\)\)\.then\(load\) : load\(\)\);/);
  assert.doesNotMatch(ps, /const img = new Image\(\);\n    img\.src = src;/, "ไม่ขอทันทีตอนแผงขึ้นจอ");
  assert.match(src("art/ui/v86-art.ts"), /insetImage\(`\$\{QUEST_ART\}quest-board\.png/, "ไฟล์เดียวกับ BOARD_URL (laterPicture)");
});

test("G9.80 cont. 5 while files in view of the map are still missing the line starts nothing new (started ones go on); after 4 s of waiting it gets one slot, so a player who keeps walking still gets every picture", async () => {
  const { m, restore } = await fresh("busy");
  let clock = 1000;
  Object.defineProperty(performance, "now", { value: () => clock, configurable: true, writable: true });
  try {
    const pics = ["a", "b", "c"].map((k) => m.windowPicture(`/art/v97/${k}.png`) as unknown as FakeImage);
    const started = () => pics.filter((p) => p.src).length;
    m.holdBoardPicture(true);
    m.setLineBusy(true); // เดินอยู่: ชิ้นพื้นในจอยังโหลด
    m.holdBoardPicture(false); // ปล่อยตามเวลา 10 วินาที
    assert.equal(started(), 0, "ไฟล์ในจอมาก่อน");
    clock += 3999;
    m.setLineBusy(true);
    assert.equal(started(), 0);
    clock += 1;
    m.setLineBusy(true);
    assert.equal(started(), 1, "รอติดกัน 4 วินาที = 1 ช่อง");
    pics[0]!.finish();
    assert.equal(started(), 2, "ยังรอติดกัน = ทีละ 1 ต่อไป");
    m.setLineBusy(false); // ของในจอครบ: 2 ช่อง
    assert.equal(started(), 3);
    m.setLineBusy(true); // ของในจอขาดอีก: ที่เริ่มแล้วโหลดต่อ
    assert.equal(pics[2]!.src, "/art/v97/c.png");
    assert.equal(m.boardPictureStarted(), false, "กรอบกระดานรอช่อง");
  } finally {
    delete (performance as unknown as { now?: unknown }).now;
    restore();
  }
});

test("G9.80 cont. 4 a window opened during the first screen is not the hold coming back; a board-framed window on screen keeps the board picture loading through the cover", async () => {
  const { m, p, restore } = await fresh("pause-open");
  try {
    let paused = 0;
    m.onPicturesPaused(() => paused++);
    const icon = m.windowPicture("/art/v109/skill-thrust.png") as unknown as FakeImage;
    m.holdBoardPicture(true);
    m.needWindowPictures(); // เปิดกระเป๋าระหว่างจอแรก
    m.holdBoardPicture(true); // เฟรมถัดไป ฉากยังรอ: ไม่ใช่การกลับมารอ
    m.setLineBusy(false); // (G9.85) ไม่มีรูปบนจอที่ยังโหลด: คิวเดินต่อ
    assert.equal(paused, 0);
    assert.equal(icon.src, "/art/v109/skill-thrust.png");
    m.holdBoardPicture(false);
    const board = FakeImage.made.find((i) => i.src === m.BOARD_URL)!;
    p.frames.push({ isConnected: true, getClientRects: () => [{}] }); // กระเป๋ายังเปิดอยู่ตอนเข้าประตู
    m.holdBoardPicture(true);
    assert.equal(paused, 1);
    assert.equal(board.src, m.BOARD_URL, "กรอบที่หน้าต่างบนจอใช้อยู่ โหลดต่อ");
    assert.equal(m.boardPictureStarted(), true);
    assert.equal(icon.getAttribute("src"), null, "ไอคอนของหน้าต่างที่ปิดอยู่หยุด");
  } finally {
    restore();
  }
});

test("G9.80 cont. 4 the hat sheet, the V97 set, the old map's art and the scene follow the pause: each stops its own unfinished download and starts again after the next release", () => {
  const hat = src("art/world/headwear.ts");
  assert.ok(hat.includes("onPicturesPaused(() => {"), "แผ่นหมวกหยุดตอนจอเปลี่ยนแมพ");
  assert.ok(hat.includes("if (!started || sheetDone || sheetWorn) return;"), "มีคนสวม = โหลดต่อ");
  // (G9.100) เริ่มใหม่หลังจอโหลดปิด (afterCover) ไม่ใช่ในคิวที่จอโหลดนับ
  assert.ok(hat.includes("image.removeAttribute(\"src\");\r\n  afterCover(startSheet);") || hat.includes("image.removeAttribute(\"src\");\n  afterCover(startSheet);"));
  assert.equal(hat.match(/wantSheet\(\);/g)?.length, 3, "ทุกทางที่มีคนสวมหมวกจากแผ่นนี้ (หัวสวม · ตัวเรา · G9.100 คนในแมพ needSheet)");
  const bag = src("ui/bag-v88.ts");
  assert.ok(bag.includes("if (pauseV97Art()) warm();"), "ชุด V97 หยุดและรอปล่อยครั้งถัดไป");
  assert.ok(bag.includes("if (!picturesFree()) return warm();"), "เบราว์เซอร์ว่างหลังจอเปลี่ยนแมพขึ้น = รอต่อ");
  const scene = src("scenes/FieldScene.ts");
  assert.ok(scene.includes("this.world.setArtLeaving?.(this.transferTo !== undefined && roomMap !== this.mapId);"), "ได้ตั๋วแล้ว ภาพแมพเดิมหยุด");
  assert.ok(scene.includes("this.transferJoinedAt ??= this.link.joinStartedAt ?? performance.now();"), "(G9.82 ต่อ) เพดานนับจากตอนเริ่มขอห้อง");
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
    "ui/discard-box.ts": /\.v88-discard-card::before\{[^}]*border-image:var\(--v88-board\)\}/,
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
  assert.match(src("scenes/FieldScene.ts"), /holdMapPictures\(!picturesFree && !this\.restOpen\);[\s\S]{0,200}holdBoardPicture\(!picturesFree && !this\.restOpen\);/);
});

/** (G15.47) ถอด PNG 8 บิต RGBA ไม่สลับแถว (ภาพกรอบกระดาน) → at(x, y) = [r, g, b, a] */
function decodeRgbaPng(buf: Buffer) {
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  assert.deepEqual([buf[24], buf[25], buf[28]], [8, 6, 0], "8 บิต RGBA ไม่สลับแถว");
  const parts: Buffer[] = [];
  for (let p = 8; p < buf.length; ) {
    const len = buf.readUInt32BE(p);
    if (buf.toString("latin1", p + 4, p + 8) === "IDAT") parts.push(buf.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(parts)), stride = w * 4, px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]!, row = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? px[y * stride + x - 4]! : 0, b = y ? px[(y - 1) * stride + x]! : 0, c = x >= 4 && y ? px[(y - 1) * stride + x - 4]! : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]!;
      px[y * stride + x] = (raw[row + x]! + pred) & 255;
    }
  }
  return { w, h, at: (x: number, y: number) => [...px.subarray((y * w + x) * 4, (y * w + x) * 4 + 4)] };
}
const boardPng = () => decodeRgbaPng(readFileSync(new URL("../public/art/v71/quest/quest-board.png", import.meta.url)));
/** ขอบที่แสดงของกรอบที่วาดด้วย border-image ตรง ๆ: คลัง/เลือกอาชีพ · AUTO · กระดานภารกิจ/หน้าต่าง HUD (ครึ่งหนึ่งของต้นฉบับ) */
const NATIVE_BOARD_EDGES = [{ top: 74, side: 59, bottom: 72 }, { top: 66, side: 36, bottom: 57 }, { top: 60, side: 48, bottom: 58 }];

test("G15.47 board seams: the paper under the frame covers every 9-slice seam across the whole paper and lies only on the picture's paper", async () => {
  const m = await import("../src/art/ui/board-picture.ts");
  const img = boardPng();
  const P = m.BOARD_PAPER_SOURCE;
  assert.deepEqual([img.w, img.h], [1120, P.height]);
  // ขอบกระดาษที่เขียนไว้ตรงกับภาพ: แถวกลาง x 31–1088 · คอลัมน์กลาง y 117–540
  const cream = ([r, g, b, a]: number[]) => a === 255 && r! > 215 && g! > 195 && b! > 140 && r! > b! + 25;
  const run = (len: number, at: (i: number) => number[]) => {
    let lo = len >> 1, hi = len >> 1;
    while (lo > 0 && cream(at(lo - 1))) lo--;
    while (hi < len - 1 && cream(at(hi + 1))) hi++;
    return [lo, hi + 1];
  };
  assert.deepEqual(run(img.w, (x) => img.at(x, 320)), [P.left, img.w - P.left]);
  assert.deepEqual(run(img.h, (y) => img.at(560, y)), [P.top, P.bottom]);
  const k = m.BOARD_SEAM_OVERLAP;
  assert.ok(k >= 2 && k <= 6, "ยื่นพอคลุมจุดที่ลบขอบ");
  const n = String.raw`([\d.]+)`;
  const re = new RegExp(`^linear-gradient\\([^)]*\\) ${n}px ${n}px/calc\\(100% - ${n}px\\) calc\\(100% - ${n}px\\) no-repeat border-box,linear-gradient\\([^)]*\\) left ${n}px bottom ${n}px/calc\\(100% - ${n}px\\) ${n}px no-repeat border-box$`);
  for (const edge of NATIVE_BOARD_EDGES) {
    const r = re.exec(m.boardPaperBacking(edge));
    assert.ok(r, JSON.stringify(edge));
    const [x, y, dw, dh, x2, pb, dw2, sh] = r!.slice(1).map(Number) as number[];
    const W = 771, H = 905; // ขนาดกล่องใดก็ได้: ตรวจระยะจากขอบ
    const layers = [
      { left: x!, right: x! + W - dw!, top: y!, bottom: y! + H - dh! },
      { left: x2!, right: x2! + W - dw2!, top: H - pb! - sh!, bottom: H - pb! },
    ];
    // จอ → ภาพ แยกแกน: ช่วงมุมย่อตามความกว้างขอบที่แสดง ช่วงกลางยืด
    const sx = (d: number) => (d <= edge.side ? (d * P.slice.side) / edge.side : d >= W - edge.side ? img.w - ((W - d) * P.slice.side) / edge.side : P.slice.side + ((d - edge.side) * (img.w - 2 * P.slice.side)) / (W - 2 * edge.side));
    const sy = (d: number) => (d <= edge.top ? (d * P.slice.top) / edge.top : d >= H - edge.bottom ? P.height - ((H - d) * P.slice.bottom) / edge.bottom : P.slice.top + ((d - edge.top) * (P.height - P.slice.top - P.slice.bottom)) / (H - edge.top - edge.bottom));
    for (const l of layers) {
      // อยู่ในกระดาษของภาพเท่านั้น (ไม่ทับขอบทอง/แถบเข้ม: รอยต่อตรงนั้นจะกลายเป็นเส้นสีกระดาษ) และใต้จุดทึบทุกจุด
      const box = { x0: sx(l.left), x1: sx(l.right), y0: sy(l.top), y1: sy(l.bottom) };
      assert.ok(box.x0 >= P.left - 0.01 && box.x1 <= img.w - P.left + 0.01 && box.y0 >= P.top - 0.01 && box.y1 <= P.bottom + 0.01, `${JSON.stringify(edge)} ${JSON.stringify(box)}`);
      let clear = 0;
      for (let yy = Math.floor(box.y0); yy < Math.ceil(box.y1); yy++) for (let xx = Math.floor(box.x0); xx < Math.ceil(box.x1); xx++) if (img.at(xx, yy)[3]! < 255) clear++;
      assert.equal(clear, 0, `พื้นโผล่ที่จุดโปร่งของกรอบ ${JSON.stringify(edge)}`);
    }
    // รอยต่อทั้ง 4 เส้นมีพื้นตลอดช่วงที่ผ่านกระดาษ (เผื่อจุดที่ลบขอบข้างละ ≥ 1 px)
    const paperTop = (P.top * edge.top) / P.slice.top, paperLow = H - ((P.height - P.bottom) * edge.bottom) / P.slice.bottom;
    const [c, low] = layers as [(typeof layers)[0], (typeof layers)[0]];
    for (const seamX of [edge.side, W - edge.side]) {
      assert.ok(c.left <= seamX - 1 && c.right >= seamX + 1 && low.left <= seamX - 1 && low.right >= seamX + 1, `เส้นตั้ง ${seamX}`);
      assert.ok(c.top <= paperTop + 0.01 && c.bottom >= low.top && low.bottom >= paperLow - 0.01, `เส้นตั้งคลุมตั้งแต่ขอบบนถึงขอบล่างของกระดาษ ${JSON.stringify(edge)}`);
    }
    for (const seamY of [edge.top, H - edge.bottom]) assert.ok(c.top <= seamY - 1 && c.bottom >= seamY + 1, `เส้นนอน ${seamY} ${JSON.stringify(edge)}`);
    // เส้นนอนคลุมถึงขอบกระดาษซ้ายขวา (ช่วงมุมด้วย)
    assert.equal(c.left, Math.round(((P.left * edge.side) / P.slice.side) * 100) / 100);
  }
});

test("G15.47 board seams: the paper's colours are the picture's own along both side seams", async () => {
  const m = await import("../src/art/ui/board-picture.ts");
  const img = boardPng();
  const stops = [...m.BOARD_PAPER.matchAll(/#([0-9a-f]{6})(?: (\d+)%)?/g)].map((s, i, all) => ({ hex: s[1]!, at: s[2] ? Number(s[2]) : i === 0 ? 0 : i === all.length - 1 ? 100 : NaN }));
  assert.ok(stops.length >= 6 && stops.every((s) => Number.isFinite(s.at)));
  // (G18.120) เกิน 8 จุดสี = Chrome ใช้ shader อีกตัว เปิดหน้าต่างครั้งแรกค้าง 0.2–0.6 วินาที
  assert.ok(stops.length <= 8, `${stops.length} จุดสี`);
  for (const s of stops) {
    // ช่วงกลางที่ยืด = y 120…524 ของภาพ · เฉลี่ยแถบรอบเส้นตัดซ้าย (x 88–104) และขวา (x 1016–1032)
    const y = Math.round(120 + (s.at / 100) * 404);
    for (const [x0, x1] of [[88, 104], [1016, 1032]] as const) {
      const sum = [0, 0, 0];
      let n = 0;
      for (let yy = Math.max(118, y - 3); yy <= Math.min(526, y + 3); yy++) for (let xx = x0; xx <= x1; xx++) {
        const c = img.at(xx, yy);
        for (let i = 0; i < 3; i++) sum[i]! += c[i]!;
        n++;
      }
      const want = [0, 2, 4].map((i) => parseInt(s.hex.slice(i, i + 2), 16));
      const got = sum.map((v) => Math.round(v / n));
      assert.ok(got.every((v, i) => Math.abs(v - want[i]!) <= 4), `${s.at}% x ${x0}: ภาพ ${got} กระดาษ #${s.hex}`);
    }
  }
  // แถบกระดาษช่วงมุมล่าง: y 524 → 540 ของภาพ ตามแนวรอยต่อซ้ายขวา
  const low = [...m.BOARD_PAPER_BOTTOM.matchAll(/#([0-9a-f]{6})/g)].map((x) => x[1]!);
  assert.equal(low.length, 2);
  for (const [hex, y] of [[low[0]!, 524], [low[1]!, 540]] as const) {
    for (const x0 of [88, 1016]) {
      const sum = [0, 0, 0];
      for (let xx = x0; xx <= x0 + 16; xx++) for (let i = 0; i < 3; i++) sum[i]! += img.at(xx, y)[i]!;
      const got = sum.map((v) => Math.round(v / 17));
      const want = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
      assert.ok(got.every((v, i) => Math.abs(v - want[i]!) <= 4), `ล่าง y ${y} x ${x0}: ภาพ ${got} กระดาษ #${hex}`);
    }
  }
});

test("G15.47 board seams: every frame drawn straight from border-image lays the paper with its own edge widths", () => {
  for (const [file, cls] of [["ui/storage-window.ts", "sta-panel"], ["ui/class-choice.ts", "ccw-panel"]] as const) {
    assert.match(src(file), new RegExp(`\\.${cls}\\{[^}]*border-width:74px 59px 72px;border-image:url\\("\\$\\{board\\}"\\) 120 96 116 fill;background:\\$\\{boardPaperBacking\\(\\{ top: 74, side: 59, bottom: 72 \\}\\)\\};`), file);
  }
  assert.match(src("ui/auto-window.css"), /\.au-sheet::before \{[^}]*border-width: 66px 36px 57px;[^}]*background: var\(--au-paper\);/);
  assert.match(src("ui/auto-window.ts"), /setProperty\("--au-paper", boardPaperBacking\(\{ top: 66, side: 36, bottom: 57 \}\)\)/);
  // กระดานภารกิจ/หน้าต่าง HUD: borderImage() วาดขอบครึ่งหนึ่งของต้นฉบับ · หน้าสมุดภารกิจ (.journal) ไม่มี v71-skin จึงไม่มีกรอบและไม่มีพื้น
  assert.match(src("ui/town-panels.ts"), /\.tboard-frame\.v71-skin::before\{background:\$\{boardPaperBacking\(BOARD_EDGE\)\}\}/);
  assert.match(src("ui/town-panels.ts"), /const BOARD_EDGE = \{ top: QUEST_UI\.board\.nineSlice\.top \/ 2, side: QUEST_UI\.board\.nineSlice\.left \/ 2, bottom: QUEST_UI\.board\.nineSlice\.bottom \/ 2 \};/);
  assert.match(src("art/ui/v71-art.ts"), /fill \/ \$\{s\.top \/ 2\}px \$\{s\.right \/ 2\}px \$\{s\.bottom \/ 2\}px \$\{s\.left \/ 2\}px stretch/);
});
