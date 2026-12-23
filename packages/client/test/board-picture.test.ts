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
