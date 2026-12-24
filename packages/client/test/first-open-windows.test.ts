// (G18.79 แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) เปิดกระเป๋า (I) และหน้าสกิล (K) ครั้งแรกค้าง 588–797 / 446–509 ms
// ต้นเหตุจากโค้ด: ui/panel-surface.ts วาดผิวแผงลงแคนวาส 2 เท่าแล้ว toDataURL WebP บนเธรดหลักรวดเดียว
//   กระเป๋า 2 แผง (1532×1534 + 1186×1510) · หน้าสกิล 2528×1360 ทั้งที่กรอบหน้าสกิลซ่อนชิ้นหลังไว้ (ผิวไม่เคยขึ้นจอ)
// แก้: ไม่วาดผิวที่ซ่อน · แผงใหญ่เข้ารหัสด้วย toBlob (ตัวเข้ารหัสเดิม คุณภาพเดิม) · วาดผิวกระเป๋าไว้ก่อนทีละขั้นต่อเฟรม
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ASYNC_AREA, SurfaceWarm, measureHidden, parseSurface, type SurfaceArgs } from "../src/ui/panel-surface.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");

const BOARD = 'url("/art/v71/quest/quest-board.png") 120 96 116 96 fill / 60px 48px 58px 48px stretch';

test("parseSurface reads the 9-slice value the panels set, and refuses what render() refused", () => {
  assert.deepEqual(parseSurface(BOARD, 766, 767), { src: "/art/v71/quest/quest-board.png", w: 766, h: 767, slice: [120, 96, 116, 96], edge: [60, 48, 58, 48] });
  assert.equal(parseSurface(BOARD, 0, 0), undefined, "hidden = size 0");
  assert.equal(parseSurface(BOARD, 8, 100, 8), undefined, "a skin no bigger than its pad");
  assert.equal(parseSurface("", 500, 500), undefined, "no picture");
  assert.equal(parseSurface('url("/a.png") 0 0 0 0 fill / 1px 1px 1px 1px stretch', 500, 500), undefined, "no slice");
  assert.equal(parseSurface(BOARD, 90, 500), undefined, "edges wider than the box");
});

test("big panels encode off the main thread with the same encoder and quality; small skins and the item popup keep the old path", () => {
  const ps = read("src/ui/panel-surface.ts");
  assert.equal(ASYNC_AREA, 1024 * 1024);
  // แผงกระเป๋า 2 เท่า: 1532×1534 และ 1186×1510 เกิน · ช่อง ~144×144 และกล่องรายละเอียด 720×~800 ไม่เกิน
  assert.ok(1532 * 1534 > ASYNC_AREA && 1186 * 1510 > ASYNC_AREA);
  assert.ok(144 * 144 <= ASYNC_AREA && 720 * 820 <= ASYNC_AREA);
  assert.match(ps, /if \(canvas\.width \* canvas\.height <= ASYNC_AREA \|\| typeof canvas\.toBlob !== "function"\) return canvas\.toDataURL\("image\/webp", \.96\);/);
  assert.match(ps, /canvas\.toBlob\(\(blob\) => \(blob \? ok\(URL\.createObjectURL\(blob\)\) : fail\(new Error\("toBlob"\)\)\), "image\/webp", \.96\);/);
  // ถอดรหัสก่อนใส่ CSS · คืนหน่วยความจำตอนหน้าต่างทั้งหมดถูกทิ้ง
  assert.match(ps, /return img\.decode\(\)\.then\(\(\) => void blobs\.set\(url, img\), \(\) => undefined\)\.then\(\(\) => url\);/);
  assert.match(ps, /for \(const url of blobs\.keys\(\)\) URL\.revokeObjectURL\(url\);/);
  // การวาด 9 ชิ้นเหมือนเดิมทุกค่า (ภาพเดิมทุกจุด)
  assert.match(ps, /canvas\.width = w \* 2;\n    canvas\.height = h \* 2;/);
  assert.match(ps, /ctx\.drawImage\(img,sx\[i\]!,sy\[j\]!,sx\[i\+1\]!-sx\[i\]!,sy\[j\+1\]!-sy\[j\]!,\n        dx\[i\]!,dy\[j\]!,dx\[i\+1\]!-dx\[i\]!,dy\[j\+1\]!-dy\[j\]!\);/);
});

test("a box that hides its ::before gets no surface: the skill frame (.skw .skw-frame::before) never showed the 2528×1360 one", () => {
  const ps = read("src/ui/panel-surface.ts");
  assert.match(ps, /return typeof getComputedStyle !== "function" \|\| getComputedStyle\(node, "::before"\)\.display !== "none";/);
  assert.match(ps, /if \(!a \|\| !surfaceShown\(node\)\) return;/);
  assert.match(ps, /return a && surfaceShown\(p\) \? \[a\] : \[\];/);
  // ผิววาดที่ชิ้นหลังเท่านั้น และกรอบหน้าสกิลซ่อนชิ้นหลัง (พื้นสีเรียบ)
  assert.match(read("src/ui/shop-d2.ts"), /\.d2-stage \[data-smooth="1"\]::before\{border:none!important;background:var\(--panel-surface\)/);
  const skw = read("src/ui/skill-window.ts");
  assert.match(skw, /\.skw \.skw-frame\{background:#112b2c;border:2px solid #bd9855;border-radius:16px;box-sizing:border-box\}/);
  assert.match(skw, /\.skw \.skw-frame::before\{display:none\}/);
  assert.match(read("src/ui/skill-frame.ts"), /el\("section", "d2-panel skw-frame", stage\)/);
});

/** กล่องปลอมพอให้ measureHidden ทำงาน: ซ่อน = ขนาด 0 แบบเบราว์เซอร์ */
function fakeBox(w: number, h: number, board = BOARD) {
  const props = new Map<string, string>([["--d2-board", board]]);
  const seen: string[] = [];
  const box = {
    hidden: true,
    classList: { contains: () => false },
    style: {
      visibility: "",
      getPropertyValue: (k: string) => props.get(k) ?? "",
      setProperty: (k: string, v: string) => void props.set(k, v),
      removeProperty: (k: string) => void props.delete(k),
    },
    get offsetWidth() {
      seen.push(`w:${box.hidden ? "hidden" : props.get("content-visibility") ?? "full"}`);
      return box.hidden ? 0 : w;
    },
    get offsetHeight() {
      return box.hidden ? 0 : h;
    },
    props,
    seen,
  };
  return box;
}

test("measureHidden lays the closed window out without painting it, measures with the window's own layout, then puts everything back", () => {
  const rootBox = { hidden: true, style: { visibility: "" } };
  const a = fakeBox(766, 767);
  const b = fakeBox(593, 755);
  b.props.set("content-visibility", "auto");
  let laidOut = 0;
  const out = measureHidden(rootBox as unknown as HTMLElement, [a, b] as unknown as HTMLElement[], () => {
    laidOut++;
    assert.equal(rootBox.hidden, false);
    assert.equal(rootBox.style.visibility, "hidden", "nothing shows even for a moment");
    assert.equal(a.hidden, false);
  });
  assert.equal(laidOut, 1);
  assert.deepEqual(out.map((x) => [x.w, x.h]), [[766, 767], [593, 755]]);
  assert.deepEqual(a.seen, ["w:hidden"], "inside the panel is skipped (content-visibility:hidden) while measuring");
  // คืนสภาพเดิมทุกค่า
  assert.equal(rootBox.hidden, true);
  assert.equal(rootBox.style.visibility, "");
  assert.equal(a.hidden, true);
  assert.equal(b.hidden, true);
  assert.equal(a.props.has("content-visibility"), false);
  assert.equal(b.props.get("content-visibility"), "auto");
  // layout พังก็คืนสภาพ
  assert.throws(() => measureHidden(rootBox as unknown as HTMLElement, [a] as unknown as HTMLElement[], () => { throw new Error("x"); }));
  assert.equal(rootBox.hidden, true);
  assert.equal(a.hidden, true);
});

test("SurfaceWarm waits for the real board frame, measures one window per frame, then paints one panel at a time", async () => {
  const one = (w: number): SurfaceArgs => ({ src: "/b.png", w, h: 10, slice: [1, 1, 1, 1], edge: [1, 1, 1, 1] });
  const started: number[] = [];
  const finish: (() => void)[] = [];
  let measured = 0;
  const warm = new SurfaceWarm(
    () => [() => (measured++, [one(1), one(2)]), () => { throw new Error("cannot measure"); }],
    (a) => {
      started.push(a.w);
      return new Promise<void>((ok) => finish.push(ok));
    },
  );
  warm.tick(false);
  assert.equal(measured, 0, "board not ready: nothing (no extra board download, no line jumping)");
  warm.tick(true);
  assert.equal(measured, 1);
  assert.deepEqual(started, [], "a frame with a measure starts no paint");
  warm.tick(true);
  assert.deepEqual(started, [], "a window that cannot be measured is skipped (the open paints it the old way)");
  warm.tick(true);
  assert.deepEqual(started, [1]);
  warm.tick(true);
  warm.tick(true);
  assert.deepEqual(started, [1], "the next panel waits until the previous one is encoded and decoded");
  finish[0]!();
  await new Promise((r) => setTimeout(r, 0));
  warm.tick(true);
  assert.deepEqual(started, [1, 2]);
  finish[1]!();
  await new Promise((r) => setTimeout(r, 0));
  warm.tick(true);
  assert.equal(warm.done, true);
  warm.tick(true);
  assert.deepEqual(started, [1, 2]);
});

test("the HUD warms the bag's two panels every frame from FieldScene, after the old warm-up order, and ?windowwarm=0 turns it off", () => {
  const hud = read("src/art/hud/art-hud.ts");
  assert.match(hud, /private readonly windowWarm = new SurfaceWarm\(\(\) => \(windowWarmOff\(\) \? \[\] : \[\(\) => this\.v88\.surfaceTargets\(\)\]\)\);/);
  assert.match(hud, /warmWindows\(ready: boolean\): void \{\n    if \(!this\.destroyed\) this\.windowWarm\.tick\(ready\);/);
  assert.match(hud, /new URLSearchParams\(location\.search\)\.get\("windowwarm"\) === "0"/);
  const bag = read("src/ui/bag-v88.ts");
  assert.match(bag, /surfaceTargets\(\): SurfaceArgs\[\] \{\n    if \(this\.opened\) return \[\];\n    return measureHidden\(this\.root, PANEL_KEYS\.map\(\(k\) => this\.panels\[k\]\), \(\) => this\.layout\(\)\);/);
  const scene = read("src/scenes/FieldScene.ts");
  assert.match(scene, /setLineBusy\([^\n]*\);\n[^\n]*\n    this\.firstUse\?\.setActive\(this\.restOpen\);\n[^\n]*\n    this\.hud\.warmWindows\?\.\(boardPictureReady\(\)\);/);
});
