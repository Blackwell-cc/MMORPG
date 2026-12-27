// (G6.92 แชมป์ ทีม G 25 ธ.ค. 2026) ลากแนวถนนจากภาพแผนที่ย่อของแมพ (ถนนสีเทาบนหญ้าเขียว) เป็นเส้นกลางถนน + ครึ่งความกว้าง
// พิมพ์ไฟล์ TypeScript ออกหน้าจอ แล้ววางลง packages/shared/src/data/<แมพ>-roads.ts เอง (ไม่สุ่ม ผลเดิมทุกครั้ง)
// ตัววางกลุ่มมอน (field-packs.ts) ใช้เส้นนี้กันมอนออกจากถนน · ต้องรันใหม่เมื่อภาพแผนที่ย่อของแมพเปลี่ยน
//
//   node tools/map-roads-trace.mjs --image art/final/meadow-v64/minimap.png --world 7680x4320 --name MEADOW_ROADS [--check <png>]
//
// ขั้นตอน: 1) จุดที่สีเป็นถนน (แดงพอ ๆ กับเขียวและน้ำเงิน ไม่อิ่มสี) 2) เกลี่ย 7×7 ตามเสียงข้างมาก 3) เก็บเฉพาะชิ้นใหญ่ (โครงถนน)
// ทิ้งหิน เต็นท์ ต้นเบิร์ช 4) อุดรูเล็ก (ไม้กระดานสะพาน) 5) บางเป็นเส้นกลาง (Zhang-Suen) แล้วเดินเป็นเส้น ตัดกิ่งปลายลอยสั้น
// 6) ลดจุดด้วย Douglas-Peucker 7) ครึ่งความกว้างของแต่ละเส้น = เปอร์เซ็นไทล์ 90 ของระยะถึงขอบถนนตามเส้นกลาง
// --check <png>: ภาพตรวจ (ถนนชมพูจาง เส้นกลางเหลือง) ไว้ดูว่าตรงภาพจริง
//
// (G6.95 แชมป์ ทีม G 25 ธ.ค.) แมพอื่น: ค่าต่อแมพอยู่ tools/roads/<แมพ>.json (ภาพ ขนาดโลก สีถนน ส่วนที่ไม่นับ เส้นเติมมือ)
//   node tools/map-roads-trace.mjs --all --out packages/shared/src/data/field-roads.ts [--check-dir <โฟลเดอร์>]
//   (G6.111) --only แมพ,แมพ = ลากเฉพาะแมพนั้น แมพอื่นคงข้อความเดิมในไฟล์ --out (27 ธ.ค. ภาพพื้นทุกแมพได้ลายใหม่ G9.109
//   ถนนอยู่ที่เดิมแต่สีเปลี่ยน ค่าสีของ 13 แมพแรกจึงลากซ้ำแล้วติดลายหญ้า เส้นที่ลากไว้ก่อนยังตรงภาพ)
//   เขียน FIELD_ROADS ของทุกแมพในโฟลเดอร์นั้นลงไฟล์เดียว · ภาพตรวจ <แมพ>.png: ที่ลากได้เหลือง เส้นเติมมือฟ้า
//   ภาพ .webp แปลงเป็น PNG ด้วย ffmpeg ก่อน (ต้องมี ffmpeg ในเครื่อง)
//   mask.mode "grey" = แบบทุ่งใบอ่อน (ถนนเทา) · "redder" = ดินแดงกว่าหญ้า (r − g ≥ rgMin) · ignore = กรอบ [x0, y0, x1, y1] พิกัดภาพที่ไม่นับ
//   (รอบ 3) gbMax = ตัดสีเหลืองจัด (หญ้าแห้งสีทองบนดินแดง ผาอัคนี) g − b ไม่เกินค่านี้
//   (ต้นไม้ใบแดง หลังคา กองฟาง) · maxHalf = ทิ้งเส้นที่ครึ่งความกว้างเกินนี้ (px ภาพ: ก้อนสี ไม่ใช่ถนน)
//   hand = เส้นที่ภาพจางจนลากเองไม่ได้ ใส่มือเป็นพิกัดภาพ { half, line } · ต้องดูภาพตรวจทุกครั้งที่แก้
//   (รอบ 4) noPack = กรอบ [x0, y0, x1, y1] พิกัดภาพที่ห้ามฝูงยืน (สิ่งของใหญ่ที่ collision ยังเดินผ่านได้ เช่น ท่อส่งน้ำ ตัวเรือ ศาลา)
//   ไม่ใช่ถนน ไม่เปลี่ยน collision · เขียนเป็น FIELD_NO_PACK พิกัดโลกในไฟล์เดียวกัน · ภาพตรวจเป็นกรอบม่วง
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback; };
const IMAGE = opt("image", "art/final/meadow-v64/minimap.png");
const [WORLD_W, WORLD_H] = opt("world", "7680x4320").split("x").map(Number);
const NAME = opt("name", "MEADOW_ROADS");
const CHECK = opt("check", "");
// สีถนน (ทุ่งใบอ่อน v64): ถนน ~ (100–125, 113–130, 111–118) · หญ้า ~ (38–46, 100, 100) · หิน (141,134,95) · สะพาน (174,140,122)
/** ค่าตั้งต้น = ทุ่งใบอ่อน (ผลเดิมทุกจุด) */
const CLI_OPTIONS = {
  mask: { mode: "grey", rMin: Number(opt("r-min", "78")), rMax: Number(opt("r-max", "165")), spread: Number(opt("spread", "34")), gb: Number(opt("gb", "22")), bMin: Number(opt("b-min", "80")) },
  keep: Number(opt("keep", "6000")), hole: Number(opt("hole", "1500")), spur: Number(opt("spur", "40")), eps: Number(opt("eps", "1.5")),
};

/** สีของจุดนี้เป็นถนนไหม ตามค่าของแมพ */
function roadColour(m) {
  if (m.mode === "redder") return (r, g, b) => r >= m.rMin && r <= m.rMax && r - g >= m.rgMin && g - b >= (m.gbMin ?? -255) && g - b <= (m.gbMax ?? 255);
  return (r, g, b) => r >= m.rMin && r <= m.rMax && Math.max(r, g, b) - Math.min(r, g, b) <= m.spread && Math.abs(g - b) <= m.gb && b >= m.bMin;
}

/** อ่านภาพ PNG หรือ WebP (แปลงด้วย ffmpeg ไปไฟล์ชั่วคราว) */
export function readImage(file) {
  if (!/\.webp$/i.test(file)) return readPng(file);
  const tmp = path.join(os.tmpdir(), `roads-${process.pid}-${path.basename(file, ".webp")}.png`);
  const r = spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-i", file, tmp], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg แปลง ${file} ไม่ได้: ${r.error?.message ?? r.stderr}`);
  try { return readPng(tmp); } finally { fs.rmSync(tmp, { force: true }); }
}

export function readPng(file) {
  const b = fs.readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString("ascii", p + 4, p + 8), data = b.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[12] !== 0) throw new Error("PNG 8 บิต ไม่สลับแถวเท่านั้น"); ct = data[9]; }
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    p += 12 + len;
  }
  const ch = ct === 6 ? 4 : ct === 2 ? 3 : 0;
  if (!ch) throw new Error(`ชนิดสี ${ct}`);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch, out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) out[(y * w + x) * 4 + k] = k < ch ? cur[x * ch + k] : 255;
    [prev, cur] = [cur, prev];
  }
  return { w, h, data: out };
}

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const x of buf) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
export function writePng(file, { w, h, data }) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) data.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]));
}

/** ภาพแผนที่ย่อ → เส้นกลางถนน (พิกัดภาพ) และครึ่งความกว้าง (px ภาพ) */
export function traceRoads(im, o = CLI_OPTIONS) {
  const { w, h, data } = im;
  const { keep: KEEP, hole: HOLE, spur: SPUR, eps: EPS } = o;
  const isRoad = roadColour(o.mask);
  const raw = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) raw[i] = isRoad(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) ? 1 : 0;
  for (const [x0, y0, x1, y1] of o.ignore ?? []) for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) raw.fill(0, y * w + Math.max(0, x0), y * w + Math.min(w, x1));
  // เกลี่ย: 7×7 มีจุดถนนอย่างน้อย 42%
  const sm = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = 0, t = 0;
    for (let yy = Math.max(0, y - 3); yy <= Math.min(h - 1, y + 3); yy++) for (let xx = Math.max(0, x - 3); xx <= Math.min(w - 1, x + 3); xx++) { t++; n += raw[yy * w + xx]; }
    sm[y * w + x] = n >= 0.42 * t ? 1 : 0;
  }
  const flood = (start, inside, mark) => {
    const comp = [start]; mark[start] = 1; let edge = false;
    for (let i = 0; i < comp.length; i++) {
      const k = comp[i], x = k % w, y = (k / w) | 0;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (inside(q) && !mark[q]) { mark[q] = 1; comp.push(q); }
      }
    }
    return { comp, edge };
  };
  // ชิ้นใหญ่เท่านั้น
  const mask = new Uint8Array(w * h);
  { const seen = new Uint8Array(w * h);
    for (let s = 0; s < w * h; s++) if (sm[s] && !seen[s]) { const { comp } = flood(s, (q) => sm[q] === 1, seen); if (comp.length >= KEEP) for (const k of comp) mask[k] = 1; } }
  // อุดรูเล็ก
  { const seen = new Uint8Array(w * h);
    for (let s = 0; s < w * h; s++) if (!mask[s] && !seen[s]) { const { comp, edge } = flood(s, (q) => mask[q] === 0, seen); if (!edge && comp.length < HOLE) for (const k of comp) mask[k] = 1; } }
  // บางเป็นเส้นกลาง
  const sk = Uint8Array.from(mask);
  const N = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : sk[y * w + x]);
  const ring8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  for (let changed = true; changed;) {
    changed = false;
    for (const step of [0, 1]) {
      const del = [];
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        if (!sk[y * w + x]) continue;
        const p = ring8.map(([dx, dy]) => N(x + dx, y + dy));
        const B = p.reduce((a, b) => a + b, 0);
        if (B < 2 || B > 6) continue;
        let A = 0;
        for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) A++;
        if (A !== 1) continue;
        if (step === 0 ? p[0] * p[2] * p[4] === 0 && p[2] * p[4] * p[6] === 0 : p[0] * p[2] * p[6] === 0 && p[0] * p[4] * p[6] === 0) del.push(y * w + x);
      }
      for (const k of del) sk[k] = 0;
      if (del.length) changed = true;
    }
  }
  // ระยะถึงขอบถนน (chamfer)
  const dt = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) dt[i] = mask[i] ? 1e9 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!dt[i]) continue; let v = dt[i];
    if (x > 0) v = Math.min(v, dt[i - 1] + 1); if (y > 0) { v = Math.min(v, dt[i - w] + 1); if (x > 0) v = Math.min(v, dt[i - w - 1] + 1.414); if (x < w - 1) v = Math.min(v, dt[i - w + 1] + 1.414); } dt[i] = v; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!dt[i]) continue; let v = dt[i];
    if (x < w - 1) v = Math.min(v, dt[i + 1] + 1); if (y < h - 1) { v = Math.min(v, dt[i + w] + 1); if (x < w - 1) v = Math.min(v, dt[i + w + 1] + 1.414); if (x > 0) v = Math.min(v, dt[i + w - 1] + 1.414); } dt[i] = v; }
  // เดินเป็นเส้น: ปลาย (crossing 1) และทางแยก (crossing ≥ 3) เป็นจุดต่อ
  const cross = (k) => { const x = k % w, y = (k / w) | 0, p = ring8.map(([dx, dy]) => N(x + dx, y + dy)); let A = 0; for (let i = 0; i < 8; i++) if (!p[i] && p[(i + 1) % 8]) A++; return A; };
  const nbs = (k) => { const x = k % w, y = (k / w) | 0, o = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (N(x + dx, y + dy)) o.push((y + dy) * w + x + dx); return o; };
  const deg = new Map();
  for (let k = 0; k < w * h; k++) if (sk[k]) deg.set(k, cross(k));
  const isNode = (k) => deg.get(k) !== 2;
  const visited = new Set(), lines = [];
  const walk = (start, first) => {
    const line = [start, first];
    visited.add(first);
    let cur = first;
    while (!isNode(cur)) {
      const nx = nbs(cur).filter((q) => !visited.has(q) && q !== start);
      if (!nx.length) { const end = nbs(cur).find((q) => isNode(q) && q !== line[line.length - 2]); if (end !== undefined) line.push(end); break; }
      cur = nx[0];
      if (!isNode(cur)) visited.add(cur);
      line.push(cur);
    }
    return line;
  };
  for (const [k] of deg) if (isNode(k)) for (const n of nbs(k)) if (!visited.has(n) && !isNode(n)) lines.push(walk(k, n));
  for (const [k] of deg) if (!visited.has(k) && !isNode(k)) { visited.add(k); const n = nbs(k).find((q) => !visited.has(q)); if (n !== undefined) { const l = walk(k, n); l.push(k); lines.push(l); } }
  const pt = (k) => [k % w, (k / w) | 0];
  const len = (l) => { let s = 0; for (let i = 1; i < l.length; i++) { const [a, b] = pt(l[i - 1]), [c, d] = pt(l[i]); s += Math.hypot(c - a, d - b); } return s; };
  const free = (l) => deg.get(l[0]) === 1 || deg.get(l[l.length - 1]) === 1;
  const kept = lines.filter((l) => len(l) >= 3 && !(free(l) && len(l) < SPUR));
  const dp = (P) => {
    if (P.length < 3) return P;
    const a = P[0], b = P[P.length - 1];
    let best = -1, bi = 0;
    for (let i = 1; i < P.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - P[i][1]) - (a[0] - P[i][0]) * (b[1] - a[1])) / Math.max(1e-9, Math.hypot(b[0] - a[0], b[1] - a[1])); if (d > best) [best, bi] = [d, i]; }
    return best <= EPS ? [a, b] : [...dp(P.slice(0, bi + 1)).slice(0, -1), ...dp(P.slice(bi))];
  };
  const roads = kept.map((l) => { const v = l.map((k) => dt[k]).sort((a, b) => a - b); return { half: v[Math.floor(0.9 * (v.length - 1))], line: dp(l.map(pt)) }; })
    .filter((r) => o.maxHalf === undefined || r.half <= o.maxHalf);
  // เรียงตามจุดแรก (บนลงล่าง ซ้ายไปขวา) ให้ผลอ่านง่ายและเดิมทุกครั้ง
  roads.sort((a, b) => a.line[0][1] - b.line[0][1] || a.line[0][0] - b.line[0][0]);
  return { mask, roads };
}

/** เส้นพิกัดภาพ → พิกัดโลก */
function toWorld(im, worldW, worldH, roads) {
  const sx = worldW / im.w, sy = worldH / im.h;
  return roads.map((r) => ({ half: Math.round(r.half * sx), line: r.line.map(([x, y]) => [Math.round((x + 0.5) * sx), Math.round((y + 0.5) * sy)]), ...(r.hand ? { hand: true } : {}) }));
}

/** ภาพตรวจ: ที่นับเป็นถนนชมพูจาง เส้นที่ลากได้เหลือง เส้นเติมมือฟ้า กรอบที่ไม่นับแดง กรอบห้ามฝูงม่วง */
function checkPicture(file, im, mask, roads, ignore = [], noPack = []) {
  const out = Buffer.from(im.data);
  for (let i = 0; i < im.w * im.h; i++) if (mask[i]) { out[i * 4] = (out[i * 4] + 255) >> 1; out[i * 4 + 1] >>= 1; out[i * 4 + 2] = (out[i * 4 + 2] + 200) >> 1; }
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= im.w || y >= im.h) return; const k = (y * im.w + x) * 4; out[k] = c[0]; out[k + 1] = c[1]; out[k + 2] = c[2]; };
  for (const [x0, y0, x1, y1] of ignore) for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) put(x, y, [255, 40, 40]);
  for (const [x0, y0, x1, y1] of ignore) for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) put(x, y, [255, 40, 40]);
  for (const [x0, y0, x1, y1] of noPack) for (let k = 0; k < 3; k++) {
    for (let x = x0; x <= x1; x++) for (const y of [y0 + k, y1 - k]) put(x, y, [190, 60, 255]);
    for (let y = y0; y <= y1; y++) for (const x of [x0 + k, x1 - k]) put(x, y, [190, 60, 255]);
  }
  for (const r of roads) for (let i = 1; i < r.line.length; i++) {
    const [a, b] = r.line[i - 1], [c, d] = r.line[i], n = Math.ceil(Math.hypot(c - a, d - b));
    for (let t = 0; t <= n; t++) { const x = Math.round(a + ((c - a) * t) / n), y = Math.round(b + ((d - b) * t) / n); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) put(x + dx, y + dy, r.hand ? [40, 230, 255] : [255, 255, 0]); }
  }
  writePng(file, { w: im.w, h: im.h, data: out });
}

/** กรอบพิกัดภาพ → พิกัดโลก (ขยายออกให้คลุมทั้งพิกเซลขอบ) */
function boxesToWorld(im, worldW, worldH, boxes) {
  const sx = worldW / im.w, sy = worldH / im.h;
  return boxes.map(([x0, y0, x1, y1]) => [Math.floor(x0 * sx), Math.floor(y0 * sy), Math.ceil((x1 + 1) * sx), Math.ceil((y1 + 1) * sy)]);
}

/** แมพจาก tools/roads/<แมพ>.json → เส้นพิกัดโลก (ลากได้ + เติมมือ) · noPack = กรอบห้ามฝูงพิกัดโลก */
export function traceMap(config, checkFile) {
  const im = readImage(config.image);
  const o = { ...CLI_OPTIONS, ...config, mask: { ...CLI_OPTIONS.mask, ...config.mask } };
  const { mask, roads } = traceRoads(im, o);
  const all = [...roads, ...(config.hand ?? []).map((r) => ({ ...r, hand: true }))];
  if (checkFile) checkPicture(checkFile, im, mask, all, config.ignore, config.noPack);
  return Object.assign(toWorld(im, config.world[0], config.world[1], all), { noPack: boxesToWorld(im, config.world[0], config.world[1], config.noPack ?? []) });
}

const lineText = (r) => `  { half: ${r.half}, line: [${r.line.map(([x, y]) => `[${x}, ${y}]`).join(", ")}]${r.hand ? ", hand: true" : ""} },`;

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop()) && args.includes("--all")) {
  const dir = opt("dir", "tools/roads"), out = opt("out", ""), checkDir = opt("check-dir", "");
  if (!out) throw new Error("--all ต้องมี --out <ไฟล์ .ts>");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  const noPack = [];
  const only = opt("only", "") ? new Set(opt("only", "").split(",")) : undefined;
  const before = only ? fs.readFileSync(out, "utf8").replace(/\r\n/g, "\n") : "";
  /** ข้อความเดิมของแมพนี้ในไฟล์ out */
  const kept = (id) => {
    const roads = new RegExp(`  // [^\\n]*\\n  "${id}": \\[\\n[\\s\\S]*?\\n  \\],`).exec(before);
    if (!roads) throw new Error(`ไม่มี ${id} ใน ${out}: ใส่ใน --only`);
    return { roads: roads[0], noPack: new RegExp(`^  "${id}": \\[\\[[^\\n]*`, "m").exec(before.slice(before.indexOf("FIELD_NO_PACK")))?.[0] };
  };
  const text = [
    `// สร้างด้วย node tools/map-roads-trace.mjs --all --out ${out.replace(/\\/g, "/")} จากค่าต่อแมพใน ${dir}/*.json · ห้ามแก้มือ รันใหม่เมื่อภาพหรือค่าเปลี่ยน`,
    `// เส้นกลางถนนพิกัดโลก · half = ครึ่งความกว้าง (px โลก) · hand = เส้นที่เติมมือเพราะภาพจาง`,
    `import type { RoadLine } from "./field-packs.ts";`,
    ``,
    `export const FIELD_ROADS: Readonly<Record<string, readonly RoadLine[]>> = {`,
  ];
  for (const f of files) {
    const id = f.replace(/\.json$/, "");
    if (only && !only.has(id)) {
      const old = kept(id);
      text.push(old.roads);
      if (old.noPack) noPack.push(old.noPack);
      continue;
    }
    const config = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const roads = traceMap(config, checkDir ? path.join(checkDir, `${id}.png`) : "");
    const halves = roads.map((r) => r.half).sort((a, b) => a - b);
    text.push(`  // ${config.image} · ${roads.length} เส้น (เติมมือ ${roads.filter((r) => r.hand).length}) · ครึ่งความกว้าง p50 ${halves[halves.length >> 1]} สูงสุด ${halves[halves.length - 1]}`);
    text.push(`  "${id}": [`, ...roads.map((r) => "  " + lineText(r)), `  ],`);
    console.error(`${id}: ${roads.length} เส้น (เติมมือ ${roads.filter((r) => r.hand).length})${roads.noPack.length ? ` · ห้ามฝูง ${roads.noPack.length} กรอบ` : ""}`);
    if (roads.noPack.length) noPack.push(`  "${id}": [${roads.noPack.map((b) => `[${b.join(", ")}]`).join(", ")}],`);
  }
  text.push(`};`, ``);
  text.push(
    `// (G6.95 รอบ 4) กรอบที่ห้ามฝูงยืน พิกัดโลก [x0, y0, x1, y1] (noPack ใน tools/roads/*.json) · สิ่งของใหญ่ที่ collision ยังเดินผ่านได้`,
    `// ตัววางฝูง (tools/map-packs-plan.mts) กันออกพร้อมระยะเดินเล่น · ไม่เปลี่ยน collision`,
    `export const FIELD_NO_PACK: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {`,
    ...noPack,
    `};`,
    ``,
  );
  fs.writeFileSync(out, text.join("\n"));
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop()) && !args.includes("--all")) {
  const im = readPng(IMAGE);
  const sx = WORLD_W / im.w, sy = WORLD_H / im.h;
  const { mask, roads } = traceRoads(im);
  const world = roads.map((r) => ({ half: Math.round(r.half * sx), line: r.line.map(([x, y]) => [Math.round((x + 0.5) * sx), Math.round((y + 0.5) * sy)]) }));
  const halves = world.map((r) => r.half).sort((a, b) => a - b);
  console.log(`// สร้างด้วย tools/map-roads-trace.mjs จาก ${IMAGE} (${im.w}×${im.h} → โลก ${WORLD_W}×${WORLD_H}) · ห้ามแก้มือ รันใหม่เมื่อภาพเปลี่ยน`);
  console.log(`// เส้นกลางถนน ${world.length} เส้น ${world.reduce((a, r) => a + r.line.length, 0)} จุด · ครึ่งความกว้าง (px โลก) p50 ${halves[halves.length >> 1]} p90 ${halves[Math.floor(halves.length * 0.9)]} สูงสุด ${halves[halves.length - 1]}`);
  console.log(`import type { RoadLine } from "./field-packs.ts";\n`);
  console.log(`export const ${NAME}: readonly RoadLine[] = [`);
  for (const r of world) console.log(`  { half: ${r.half}, line: [${r.line.map(([x, y]) => `[${x}, ${y}]`).join(", ")}] },`);
  console.log(`];`);
  if (CHECK) {
    const out = Buffer.from(im.data);
    for (let i = 0; i < im.w * im.h; i++) if (mask[i]) { out[i * 4] = (out[i * 4] + 255) >> 1; out[i * 4 + 1] >>= 1; out[i * 4 + 2] = (out[i * 4 + 2] + 200) >> 1; }
    for (const r of roads) for (let i = 1; i < r.line.length; i++) {
      const [a, b] = r.line[i - 1], [c, d] = r.line[i], n = Math.ceil(Math.hypot(c - a, d - b));
      for (let t = 0; t <= n; t++) { const x = Math.round(a + ((c - a) * t) / n), y = Math.round(b + ((d - b) * t) / n); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= im.w || yy >= im.h) continue; const k = (yy * im.w + xx) * 4; out[k] = 255; out[k + 1] = 230; out[k + 2] = 0; } }
    }
    writePng(CHECK, { w: im.w, h: im.h, data: out });
  }
}
