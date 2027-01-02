// (G7.214) Small picture files of the Soul Binder pieces, for the ground and the world map.
// Same source sheets, same boxes and same cut-out as extract() in
// packages/client/src/art/soul/rig/soul-binder-field/wear.mjs. Nothing is painted here.
// The bag picture needs the whole rig (34 MB of sheets); these files are about 20 KB each.
//   node tools/soul-gear-icons.mjs          write the files and the height table
//   node tools/soul-gear-icons.mjs --check  only compare with what is in the repo
import { keepInterior } from "../packages/client/src/art/soul/rig/soul-binder-field/ink.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";
import { sets } from "../packages/client/src/art/soul/rig/soul-binder-field/design.mjs";
import { contentHeight } from "./sync-visual-youngleaf.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const SHEETS = path.join(root, "packages/client/src/art/soul/images");
export const OUT = path.join(root, "packages/client/public/art/soul-gear");
export const TABLE = path.join(root, "packages/client/src/art/ui/soul-gear-content.ts");
const SIZE = 128, LONGEST = (SIZE * 103) / 112;

/** 8-bit RGB or RGBA PNG without interlacing → RGBA */
function readPng(file) {
  const b = fs.readFileSync(file), w = b.readUInt32BE(16), h = b.readUInt32BE(20), type = b[25];
  if (b[24] !== 8 || (type !== 2 && type !== 6) || b[28] !== 0) throw new Error(file + ": unexpected PNG kind");
  const parts = [];
  for (let at = 8; at < b.length;) {
    const size = b.readUInt32BE(at);
    if (b.toString("latin1", at + 4, at + 8) === "IDAT") parts.push(b.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  const raw = inflateSync(Buffer.concat(parts)), n = type === 6 ? 4 : 3, row = w * n, out = new Uint8ClampedArray(w * h * 4).fill(255);
  let prev = new Uint8Array(row);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (row + 1)], line = new Uint8Array(raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)));
    for (let i = 0; i < row; i++) {
      const a = i >= n ? line[i - n] : 0, up = prev[i], c = i >= n ? prev[i - n] : 0;
      let add = 0;
      if (filter === 1) add = a;
      else if (filter === 2) add = up;
      else if (filter === 3) add = (a + up) >> 1;
      else if (filter === 4) {
        const p = a + up - c, da = Math.abs(p - a), db = Math.abs(p - up), dc = Math.abs(p - c);
        add = da <= db && da <= dc ? a : db <= dc ? up : c;
      }
      line[i] += add;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < n; k++) out[(y * w + x) * 4 + k] = line[x * n + k];
    prev = line;
  }
  return { w, h, data: out };
}

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function chunk(name, data) {
  const body = Buffer.concat([Buffer.from(name, "latin1"), data]), out = Buffer.alloc(body.length + 8);
  let crc = 0xffffffff;
  for (const v of body) crc = CRC[(crc ^ v) & 255] ^ (crc >>> 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}
function writePng({ w, h, data }) {
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) {
    const at = y * (w * 4 + 1); raw[at] = y ? 2 : 0;
    for (let i = 0; i < w * 4; i++) raw[at + 1 + i] = data[y * w * 4 + i] - (y ? data[(y - 1) * w * 4 + i] : 0);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

/** One box of a sheet. What lies outside the sheet is transparent, like drawImage. */
function crop(src, [x0, y0, w, h]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x + x0 >= src.w || y + y0 >= src.h) continue;
    for (let k = 0; k < 4; k++) data[(y * w + x) * 4 + k] = src.data[((y + y0) * src.w + x + x0) * 4 + k];
  }
  return { w, h, data };
}

/** The cut-out of sprite() in wear.mjs: the largest inked shape of the box, small highlights inside it kept. */
function cutOut(box, slot) {
  const { w, h, data: p } = box, n = w * h, mark = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    const r = p[j * 4], v = p[j * 4 + 1], b = p[j * 4 + 2];
    mark[j] = r > 222 && v > 203 && b > 171 && r >= v && v >= b && r - b < 72 ? 0 : 1;
  }
  const flood = (from, value) => {
    const q = [from]; mark[from] = 2;
    for (let a = 0; a < q.length; a++) for (const m of [q[a] - w, q[a] + w, q[a] - 1, q[a] + 1])
      if (mark[m] === value && Math.abs((m % w) - (q[a] % w)) < 2) { q.push(m); mark[m] = 2; }
    return q;
  };
  let best = [];
  for (let j = 0; j < n; j++) if (mark[j] === 1) { const q = flood(j, 1); if (q.length > best.length) best = q; }
  mark.fill(0);
  let l = w, r = 0, t = h, d = 0;
  for (const k of best) { const x = k % w, y = Math.floor(k / w); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); d = Math.max(d, y); mark[k] = 1; }
  for (let j = 0; j < n; j++) if (!mark[j]) { const q = flood(j, 0); if (keepInterior(p, w, h, q, q.length, slot)) for (const k of q) mark[k] = 1; }
  for (let j = 0; j < n; j++) if (mark[j] !== 1) p[j * 4 + 3] = 0;
  return crop(box, [l, t, 1 + r - l, 1 + d - t]);
}

/** Area average with premultiplied alpha, centred in the square like the bag picture */
function shrink(pic) {
  const k = LONGEST / Math.max(pic.width ?? pic.w, pic.h), left = SIZE / 2 - (pic.w * k) / 2, top = SIZE / 2 - (pic.h * k) / 2;
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const x0 = (x - left) / k, x1 = (x + 1 - left) / k, y0 = (y - top) / k, y1 = (y + 1 - top) / k, sum = [0, 0, 0, 0];
    for (let sy = Math.max(0, Math.floor(y0)); sy < Math.min(pic.h, y1); sy++) for (let sx = Math.max(0, Math.floor(x0)); sx < Math.min(pic.w, x1); sx++) {
      const part = (Math.min(sx + 1, x1) - Math.max(sx, x0)) * (Math.min(sy + 1, y1) - Math.max(sy, y0)), i = (sy * pic.w + sx) * 4, a = (pic.data[i + 3] / 255) * part;
      sum[0] += pic.data[i] * a; sum[1] += pic.data[i + 1] * a; sum[2] += pic.data[i + 2] * a; sum[3] += a;
    }
    const at = (y * SIZE + x) * 4, alpha = (sum[3] * 255) / ((x1 - x0) * (y1 - y0));
    if (alpha < 0.5) continue;
    for (let c = 0; c < 3; c++) data[at + c] = sum[c] / sum[3];
    data[at + 3] = alpha;
  }
  return { w: SIZE, h: SIZE, data };
}

/** A 112 × 112 drawing like a canvas: every call lays one box of a sheet through the current transform */
function drawing(paint) {
  const data = new Float64Array(SIZE * SIZE * 4), STEPS = 8, one = SIZE / 112;
  let m = [one, 0, 0, one, 0, 0];
  const kept = [], add = ([a, b, c, d, e, f]) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  paint({
    save: () => kept.push(m), restore: () => { m = kept.pop(); },
    translate: (x, y) => add([1, 0, 0, 1, x, y]), scale: (x, y) => add([x, 0, 0, y, 0, 0]),
    rotate: (r) => add([Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]),
    drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh) {
      const [a, b, c, d, e, f] = m, det = a * d - b * c;
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
        const sum = [0, 0, 0, 0];
        for (let j = 0; j < STEPS; j++) for (let i = 0; i < STEPS; i++) {
          const px = x + (i + 0.5) / STEPS - e, py = y + (j + 0.5) / STEPS - f;
          const u = ((d * px - c * py) / det - dx) / dw, v = ((a * py - b * px) / det - dy) / dh;
          if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
          const X = Math.floor(sx + u * sw), Y = Math.floor(sy + v * sh);
          if (X >= src.w || Y >= src.h) continue;
          const at = (Y * src.w + X) * 4, alpha = src.data[at + 3] / 255;
          for (let k = 0; k < 3; k++) sum[k] += src.data[at + k] * alpha;
          sum[3] += alpha;
        }
        const at = (y * SIZE + x) * 4, n = STEPS * STEPS, over = 1 - sum[3] / n; // premultiplied, new picture on top
        for (let k = 0; k < 4; k++) data[at + k] = sum[k] / n + data[at + k] * over;
      }
    },
  });
  const out = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let i = 0; i < out.length; i += 4) {
    const a = data[i + 3];
    if (a * 255 < 0.5) continue;
    for (let k = 0; k < 3; k++) out[i + k] = data[i + k] / a;
    out[i + 3] = a * 255;
  }
  return { w: SIZE, h: SIZE, data: out };
}

// The starter set of starterIcons() in wear.mjs, same boxes and same places
const STARTER = {
  scythe: (g, gear) => {
    g.translate(46, 52); g.rotate(0.8); g.scale(0.074, 0.074); g.translate(-540, -675);
    g.drawImage(gear, 26, 12, 968, 398, 26, 12, 968, 398);
    g.drawImage(gear, 745, 410, 134, 1126, 745, 410, 134, 1126);
  },
  lantern: (g, gear) => g.drawImage(gear, 230, 985, 255, 486, 27, 1, 58, 110),
  head: (g, gear) => g.drawImage(gear, 39, 410, 643, 524, 2, 12, 108, 88),
  body: (g, gear, souls) => {
    g.drawImage(souls, 843, 49, 402, 361, 1, 13, 110, 96);
    for (const side of [-1, 1]) {
      g.save(); g.translate(56 + side * 29, 29); g.rotate(-side * 0.35);
      g.drawImage(souls, 530, 474, 214, 306, -14, -6, 28, 45); g.restore();
    }
    g.drawImage(souls, 490, 24, 292, 396, 21, 12, 70, 96);
    g.drawImage(souls, 20, 520, 405, 237, 16, 3, 80, 39);
  },
  legs: (g, gear, souls) => {
    for (const side of [-1, 1]) {
      g.save(); g.translate(56, 0); g.scale(side, 1);
      g.drawImage(souls, 480, 848, 275, 372, -4, 2, 52, 74);
      g.drawImage(souls, 894, 985, 307, 198, 3, 69, 53, 37);
      g.restore();
    }
  },
};
const starterId = (part) => "sb-gear-requiem-" + part;

// Boxes of wear.mjs: scythe, lantern, hood (from clips.png), robe, trousers
const SCYTHES = {
  a: [[0, 0, 305, 256], [0, 254, 307, 242], [0, 495, 307, 252], [0, 746, 304, 278]],
  b: [[0, 0, 288, 256], [0, 249, 311, 245], [0, 478, 310, 273], [0, 729, 309, 295]],
  c: [[0, 0, 336, 258], [0, 252, 309, 247], [0, 499, 341, 254]],
};
const PLUM = [[35, 0, 529, 447], [530, 0, 427, 450], null, [0, 475, 481, 545], [497, 479, 480, 545]];

export const SOUL_RIG_PIECES = [...Object.keys(STARTER).map(starterId), ...sets.flatMap((set) => set.pieces.map((piece) => piece.id))];

/** id → PNG bytes */
export function soulGearIcons() {
  const sheets = new Map(), sheet = (name) => { if (!sheets.has(name)) sheets.set(name, readPng(path.join(SHEETS, name + ".png"))); return sheets.get(name); };
  const out = new Map();
  for (const [part, paint] of Object.entries(STARTER)) out.set(starterId(part), writePng(drawing((g) => paint(g, sheet("gear"), sheet("souls")))));
  for (const set of sets) {
    const plum = set.id === "plum", key = set.art[0], row = Number(set.art[1]) - 1, y = 256 * row;
    const boxes = plum ? PLUM : [SCYTHES[key][row], [309, y, 289, 256], null, [885, y, 334, 256], [1227, y, 303, 256]];
    set.pieces.forEach((piece, i) => {
      const pic = boxes[i] ? cutOut(crop(sheet(plum ? "plum" : key), boxes[i]), piece.slot) : crop(sheet("clips"), set.clip);
      out.set(piece.id, writePng(shrink(pic)));
    });
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const icons = soulGearIcons(), check = process.argv.includes("--check");
  const table = "// Generated by tools/soul-gear-icons.mjs (G7.214): height of the picture inside its file\n"
    + "export const SOUL_GEAR_CONTENT: Readonly<Record<string, number>> = {\n"
    + [...icons].map(([id, png]) => `  ${JSON.stringify(id)}: ${contentHeight(png)},\n`).join("") + "};\n";
  let wrong = 0, bytes = 0;
  const same = (file, want) => fs.existsSync(file) && fs.readFileSync(file).equals(Buffer.from(want));
  if (!check) fs.mkdirSync(OUT, { recursive: true });
  for (const [file, want] of [...[...icons].map(([id, png]) => [path.join(OUT, id + ".png"), png]), [TABLE, table]]) {
    bytes += want.length;
    if (check) { if (!same(file, want)) { wrong++; console.error("differs:", path.relative(root, file)); } }
    else fs.writeFileSync(file, want);
  }
  console.log(`${icons.size} pictures, ${(bytes / 1024).toFixed(0)} KB${check ? `, ${wrong} differ` : ""}`);
  if (wrong) process.exitCode = 1;
}
