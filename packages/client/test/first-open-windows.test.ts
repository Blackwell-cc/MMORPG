// (G18.79 แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) เปิดกระเป๋า (I) และหน้าสกิล (K) ครั้งแรกค้าง 588–797 / 446–509 ms
// ต้นเหตุจากโค้ด: ui/panel-surface.ts วาดผิวแผงลงแคนวาส 2 เท่าแล้ว toDataURL WebP บนเธรดหลักรวดเดียว
//   กระเป๋า 2 แผง (1532×1534 + 1186×1510) · หน้าสกิล 2528×1360 ทั้งที่กรอบหน้าสกิลซ่อนชิ้นหลังไว้ (ผิวไม่เคยขึ้นจอ)
// แก้: ไม่วาดผิวที่ซ่อน · แผงใหญ่เข้ารหัสด้วย toBlob (ตัวเข้ารหัสเดิม คุณภาพเดิม)
// วาดผิวกระเป๋าไว้ก่อนเปิด (SurfaceWarm) เอาออกตามหัวหน้าสั่ง: วัดแล้วไม่ช่วย (การ์ดจอสร้าง pipeline ครั้งแรกคือต้นเหตุ)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ASYNC_AREA } from "../src/ui/panel-surface.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");

const BOARD = 'url("/art/v71/quest/quest-board.png") 120 96 116 96 fill / 60px 48px 58px 48px stretch';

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
  assert.match(ps, /if \(edge\[1\]!\+edge\[3\]!>w \|\| edge\[0\]!\+edge\[2\]!>h\) return;\n    if \(!surfaceShown\(node\)\) return;\n    raster\(parts\[1\]!,w,h,slice,edge\)/);
  // ผิววาดที่ชิ้นหลังเท่านั้น และกรอบหน้าสกิลซ่อนชิ้นหลัง (พื้นสีเรียบ)
  assert.match(read("src/ui/shop-d2.ts"), /\.d2-stage \[data-smooth="1"\]::before\{border:none!important;background:var\(--panel-surface\)/);
  const skw = read("src/ui/skill-window.ts");
  assert.match(skw, /\.skw \.skw-frame\{background:#112b2c;border:2px solid #bd9855;border-radius:16px;box-sizing:border-box;[^}]*\}/);
  assert.match(skw, /\.skw \.skw-frame::before\{display:none\}/);
  assert.match(read("src/ui/skill-frame.ts"), /el\("section", "d2-panel skw-frame", stage\)/);
});

test("no early painting of closed windows: SurfaceWarm, measureHidden and ?windowwarm=0 are gone (measured: no help)", () => {
  const ps = read("src/ui/panel-surface.ts");
  assert.doesNotMatch(ps, /SurfaceWarm|measureHidden|warmSurface|parseSurface|warmed|hits|misses/);
  assert.match(ps, /export const surfaceStat = \{ made: 0, async: 0, mainMs: 0, worstMs: 0, worstSize: "" \};/);
  for (const f of ["src/art/hud/art-hud.ts", "src/scenes/FieldScene.ts", "src/ui/bag-v88.ts", "src/view/renderer.ts"]) {
    assert.doesNotMatch(read(f), /warmWindows|SurfaceWarm|surfaceTargets|measureHidden|windowwarm/, f);
  }
});
