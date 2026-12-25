// (G5.85 · แชมป์ 25 ธ.ค. 2026) ชั้นวาดนุ่มของเอฟเฟกต์มือใหม่: ใช้ตัววาดของ pixelfx (D:/pixelfx · MIT) ที่ความละเอียดสูง แล้วย่อให้ขอบนุ่ม
// ภาพเกมเราเป็นภาพวาดขอบนุ่ม ไม่ใช่พิกเซลก้อน จึงไม่ใช้พิกเซลจริงของ pixelfx · 1 หน่วยในไฟล์นี้ = 1 พิกเซลโลกของเกม
import { pathToFileURL } from "node:url";
import { join } from "node:path";

export const PIXELFX = process.env.PIXELFX ?? "D:/pixelfx";
const core = await import(pathToFileURL(join(PIXELFX, "src/core/index.js")).href);
const png = await import(pathToFileURL(join(PIXELFX, "tools/lib/png.mjs")).href);
export const { createFrame, clearFrame, painterFor, hex, mix, blend, clamp, lerp, seg, smooth, bump, ease, rand, fbm, noise, TAU, fit, ramp } = core;
export const { encodePNG } = png;

/** ย่อกี่เท่าจากภาพที่วาด (ขอบนุ่ม) */
const SS = 3;

/** สีของมือใหม่: ไม้ ใบไม้อ่อน ครีม ทองอ่อนยามเช้า (มืด → สว่าง) */
export const LEAF = ramp(["#23502f", "#3f7f3a", "#68ad45", "#9bd35a", "#cdee8c", "#f1fbcf", "#fffef0"]);
export const WOOD = ramp(["#3a2213", "#5f3a1d", "#8a5a2d", "#b27f44", "#d8a866", "#f0cf96", "#fff0cf"]);
export const CREAM = ramp(["#c9a35c", "#e9cc85", "#f8e7b4", "#fff6da", "#ffffff"]);
export const MINT = ramp(["#1f5a43", "#2f8a5d", "#57bd7c", "#93dfa0", "#ccf6c8", "#f0ffe9", "#ffffff"]);
export const DARK = hex("#18361f");

/** ผ้าใบหนึ่งช่องของแผ่นภาพ: กรอบโลก [x0, y0, x1, y1] ย่อเหลือ scale พิกเซลต่อหน่วยโลก */
export class Soft {
  constructor([x0, y0, x1, y1], scale) {
    this.box = [x0, y0, x1, y1];
    this.scale = scale;
    this.k = scale * SS;
    this.w = Math.round((x1 - x0) * scale);
    this.h = Math.round((y1 - y0) * scale);
    this.frame = createFrame(this.w * SS, this.h * SS, 0, 0);
    this.p = painterFor(this.frame);
    this.p.place(-x0 * this.k, -y0 * this.k, false, 0);
    this.a = 1;
  }
  clear() {
    clearFrame(this.frame);
    this.a = 1;
  }
  /** ทุกจุดในกล่อง (หน่วยโลก): fn(x, y, put) · put(สี, ความทึบ) */
  each(x0, y0, x1, y1, fn) {
    const { p, k, a } = this;
    p.each(x0 * k, y0 * k, x1 * k, y1 * k, (lx, ly, sx, sy) => fn(lx / k, ly / k, (c, al) => p.blendPx(sx, sy, c, clamp(al) * a)));
  }
  glow(x, y, r, c, k) {
    this.each(x - r, y - r, x + r, y + r, (px, py, put) => {
      const d = Math.hypot(px - x, py - y) / r;
      if (d < 1) put(c, (1 - d) * (1 - d) * k);
    });
  }
  disc(x, y, rx, ry, c, a, soft = 0.25) {
    this.each(x - rx, y - ry, x + rx, y + ry, (px, py, put) => {
      const d = Math.hypot((px - x) / rx, (py - y) / ry);
      if (d < 1) put(c, a * (1 - smooth(1 - soft, 1, d)));
    });
  }
  /** วงรีเส้นขอบนุ่ม · keep(มุม) เลือกครึ่งหน้า/หลัง */
  oval(x, y, rx, ry, w, c, a, keep) {
    const m = w + 1;
    this.each(x - rx - m, y - ry - m, x + rx + m, y + ry + m, (px, py, put) => {
      const dx = px - x, dy = py - y, ang = Math.atan2(dy / ry, dx / rx), g = Math.hypot(dx / rx, dy / ry);
      if (g === 0) return;
      const grad = Math.hypot(dx / (rx * rx), dy / (ry * ry)) / g, d = Math.abs(g - 1) / grad;
      const ka = typeof a === "function" ? a(ang) : a;
      if (d < w && (!keep || keep(ang))) put(c, ka * (1 - smooth(0.35, 1, d / w)));
    });
  }
  /** เส้นเรียวตามจุด (หัวท้ายแหลม) width(u) */
  stroke(pts, width, c, a) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const n = pts.length - 1, ws = pts.map((_, i) => (typeof width === "function" ? width(i / n) : width * Math.sin((Math.PI * i) / n) ** 0.7) / 2);
    const mw = Math.max(...ws) + 1;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    this.each(x0 - mw, y0 - mw, x1 + mw, y1 + mw, (px, py, put) => {
      let best = -1, bu = 0;
      for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9;
        const u = clamp(((px - ax) * dx + (py - ay) * dy) / L), d = Math.hypot(ax + dx * u - px, ay + dy * u - py), w = lerp(ws[i], ws[i + 1], u);
        const k = w > 0.05 ? 1 - d / w : -1;
        if (k > best) { best = k; bu = (i + u) / n; }
      }
      if (best > 0) put(typeof c === "function" ? c(bu) : c, (typeof a === "function" ? a(bu) : a) * smooth(0, 0.45, best));
    });
  }
  /** ใบไม้วาดมือ: ขอบเข้ม สองครึ่งสว่างไม่เท่ากัน เส้นกลางใบ · (x, y) = กลางใบ */
  leaf(x, y, len, ang, a, C = LEAF, turn = 1) {
    const c = Math.cos(ang), s = Math.sin(ang), W = len * 0.27 * (0.35 + 0.65 * Math.abs(turn)), out = len * 0.05 + 0.6;
    this.each(x - len * 0.62, y - len * 0.62, x + len * 0.62, y + len * 0.62, (px, py, put) => {
      const dx = px - x, dy = py - y, u = (dx * c + dy * s) / len + 0.5, v = -dx * s + dy * c;
      const shape = (uu) => (uu <= 0 || uu >= 1 ? 0 : W * Math.sin(Math.PI * uu ** 0.72) ** 0.85);
      const hw = shape(u), d = Math.abs(v);
      if (hw > 0 && d < hw) {
        const vein = d < len * 0.022 + 0.25 && u > 0.08 && u < 0.9, side = v * (turn < 0 ? -1 : 1) < 0;
        put(vein ? C[5] : side ? mix(C[3], C[4], u) : mix(C[1], C[2], u * 1.1), a * smooth(0, 0.9, hw - d));
        if (hw - d < out) put(DARK, a * 0.55 * (1 - (hw - d) / out));
      } else {
        const o = d - hw, near = u > -0.04 && u < 1.04;
        if (near && o < out) put(DARK, a * 0.5 * (1 - o / out));
      }
    });
  }
  /** เศษไม้: เสี้ยนแหลมสองข้างไม่เท่ากัน หน้าไม้สว่าง ขอบมืด */
  chip(x, y, len, ang, a, tone = 3) {
    const c = Math.cos(ang), s = Math.sin(ang), W = len * 0.17;
    this.each(x - len * 0.6, y - len * 0.6, x + len * 0.6, y + len * 0.6, (px, py, put) => {
      const dx = px - x, dy = py - y, u = (dx * c + dy * s) / len + 0.5, v = -dx * s + dy * c;
      if (u <= 0 || u >= 1) return;
      const up = W * (u < 0.3 ? u / 0.3 : 1 - ((u - 0.3) / 0.7) ** 1.7), low = W * 0.75 * (u < 0.62 ? (u / 0.62) ** 0.7 : (1 - u) / 0.38), edge = Math.min(v + up, low - v);
      if (edge <= 0) return;
      put(edge < 0.8 ? WOOD[1] : v < -W * 0.12 ? WOOD[Math.min(6, tone + 2)] : v < W * 0.3 ? WOOD[tone] : WOOD[tone - 1], a * smooth(0, 0.7, edge));
    });
  }
  /** ดาวแสงสี่แฉกขอบนุ่ม */
  star(x, y, r, c, a, rot = 0, thin = 0.16) {
    const ca = Math.cos(rot), sa = Math.sin(rot);
    this.each(x - r, y - r, x + r, y + r, (px, py, put) => {
      const dx = px - x, dy = py - y, u = Math.abs(dx * ca + dy * sa) / r, v = Math.abs(-dx * sa + dy * ca) / r;
      const m = Math.max(thin * (1 - u) ** 1.6 - v, thin * (1 - v) ** 1.6 - u);
      if (m > 0) put(c, a * smooth(0, 0.07, m));
    });
  }
  /** ก้อนฝุ่นนุ่ม ขอบไม่เรียบ */
  puff(x, y, r, a, light, dark, seed) {
    this.each(x - r * 1.2, y - r * 1.2, x + r * 1.2, y + r * 1.2, (px, py, put) => {
      const dx = px - x, dy = py - y, ang = Math.atan2(dy, dx), edge = r * (0.86 + 0.16 * noise(ang * 1.9 + 9, seed) + 0.08 * noise(ang * 4 + 3, seed + 5));
      const d = Math.hypot(dx, dy) / edge;
      if (d < 1) put(mix(light, dark, clamp(0.5 + (dy / edge) * 0.7)), a * (1 - smooth(0.55, 1, d)));
    });
  }
  /** ย่อภาพเป็น RGBA ขนาดจริงของช่อง (เฉลี่ยแบบคูณความทึบก่อน) */
  read(out, W, ox, oy) {
    const { w, h, frame: f } = this, C = f.color, fw = f.w;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let j = 0; j < SS; j++)
          for (let i = 0; i < SS; i++) {
            const c = C[(y * SS + j) * fw + x * SS + i], ca = c >>> 24;
            r += (c & 255) * ca; g += ((c >>> 8) & 255) * ca; b += ((c >>> 16) & 255) * ca; a += ca;
          }
        const o = ((oy + y) * W + ox + x) * 4;
        if (a > 0) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; out[o + 3] = Math.round(a / (SS * SS)); }
      }
  }
}
