#!/usr/bin/env node
// (G5.85) สร้างแผ่นภาพเอฟเฟกต์ของมือใหม่: node tools/novice-fx/render.mjs [โฟลเดอร์ปลายทาง] · ต้องมี pixelfx ที่ D:/pixelfx (หรือ PIXELFX=...)
// ได้ไฟล์ .png แผ่นละเอฟเฟกต์ แล้วย่อเป็น .webp ด้วย ffmpeg ไปที่ packages/client/public/art/novice-fx/ (--ship)
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { Soft, encodePNG } from "./soft.mjs";
import { BREATH, HIT, PUSH, SLASH, breath, gleam, hit, shield, shove, slash } from "./fx.mjs";

/** กรอบโลก [x0, y0, x1, y1] ขนาดย่อ จำนวนภาพ และจำนวนคอลัมน์ ต้องตรงกับ src/art/world/novice-fx.ts (มีเทสต์) */
export const SHEETS = {
  slash: { box: [20, -330, 330, 330], scale: 0.6, cols: 7, n: SLASH.frames, draw: (s, i) => slash(s, -SLASH.lead + (i + 0.5) * SLASH.step) },
  shield: { box: [-72, -72, 72, 72], scale: 0.72, cols: 9, n: PUSH.frames, draw: (s, i) => shield(s, i * PUSH.step) },
  shove: { box: [-20, -104, 124, 104], scale: 0.6, cols: 9, n: PUSH.frames, draw: (s, i) => shove(s, i * PUSH.step + 0.012) },
  "breath-back": { box: [-62, -144, 62, 28], scale: 0.72, cols: 9, n: BREATH.frames, draw: (s, i) => breath(s, (i + 0.5) * BREATH.step, true) },
  "breath-front": { box: [-62, -144, 62, 28], scale: 0.72, cols: 9, n: BREATH.frames, draw: (s, i) => breath(s, (i + 0.5) * BREATH.step, false) },
  hit: { box: [-46, -46, 46, 46], scale: 0.8, cols: 9, n: HIT.frames + 1, draw: (s, i) => (i < HIT.frames ? hit(s, i * HIT.step + 0.008) : undefined) },
  gleam: { box: [-8, -20, 116, 20], scale: 0.8, cols: 1, n: 1, draw: (s) => gleam(s) },
};

export function sheet(name) {
  const d = SHEETS[name], s = new Soft(d.box, d.scale), rows = Math.ceil(d.n / d.cols), W = s.w * d.cols, H = s.h * rows, out = new Uint8Array(W * H * 4);
  for (let i = 0; i < d.n; i++) {
    s.clear();
    d.draw(s, i);
    s.read(out, W, (i % d.cols) * s.w, Math.floor(i / d.cols) * s.h);
  }
  return { w: W, h: H, fw: s.w, fh: s.h, data: out };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1])) {
  const args = process.argv.slice(2), ship = args.includes("--ship"), dir = args.find((a) => !a.startsWith("--")) ?? "D:/upclass-tmp/novice-art/sheets";
  const only = args.filter((a) => a.startsWith("--only=")).map((a) => a.slice(7));
  mkdirSync(dir, { recursive: true });
  const pub = fileURLToPath(new URL("../../packages/client/public/art/novice-fx/", import.meta.url));
  for (const name of only.length ? only : Object.keys(SHEETS)) {
    const t0 = Date.now(), r = sheet(name), file = join(dir, name + ".png");
    writeFileSync(file, encodePNG(r.w, r.h, r.data));
    console.log(`${name} ${r.w}x${r.h} cell ${r.fw}x${r.fh} ${Date.now() - t0} ms`);
    if (!ship) continue;
    mkdirSync(pub, { recursive: true });
    const res = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-c:v", "libwebp", "-quality", "82", "-compression_level", "6", "-pix_fmt", "yuva420p", join(pub, name + ".webp")], { stdio: "inherit" });
    if (res.status !== 0) rmSync(join(pub, name + ".webp"), { force: true });
  }
}
