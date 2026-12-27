// (G6.100 แชมป์ ทีม G 25 ธ.ค. 2026) ภาพจุดบ้านของมอนบนแผนที่ย่อ ไว้ดูด้วยตาว่ากระจายทั่วแมพ: ฝูง = ส้ม · ตัวเดี่ยวและคู่ = ฟ้า
// กรอบขาว = จอ 1366×768 หน่วยโลก (มุมซ้ายล่าง ไว้เทียบขนาด) · วงจางรอบตัว = ระยะเดินเล่น
//
//   node --import tsx tools/monster-spread-picture.mts --out <โฟลเดอร์> [--maps meadow-01,hollowwood-01] [--width 1600] [--packs-only]
//   (G6.111) --homes ไฟล์ = บ้านที่เก็บไว้ (monster-spread-measure --dump) ภาพชื่อ <แมพ>-before.png · --roads = เส้นถนน (เหลือง) และกรอบห้ามมอน (แดง) · --cells = ช่องหนึ่งในสี่จอ
//
// ภาพแผนที่: ทุ่งใบอ่อน v64/minimap.png · แมพอื่นตาม tools/roads/<แมพ>.json (ต้องมี ffmpeg ในเครื่อง ไว้อ่าน .webp)
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { CELL, homesOf, type Home } from "./monster-spread-measure.mts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const opt = (k: string, f: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1]! : f);
const OUT = path.resolve(opt("out", "."));
const W = Number(opt("width", "1600"));
const VIEW = { w: 1366, h: 768 };

function mapImage(id: string): { image: string; world: [number, number] } {
  if (id === "meadow-01") return { image: "packages/client/public/art/v64/minimap.png", world: [7680, 4320] };
  const j = JSON.parse(readFileSync(`${ROOT}/tools/roads/${id}.json`, "utf8")) as { image: string; world: [number, number] };
  return { image: j.image, world: j.world };
}

function crc(buf: Buffer): number {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}
function png(rgb: Buffer, w: number, h: number): Buffer {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

mkdirSync(OUT, { recursive: true });
const saved = args.includes("--homes") ? (JSON.parse(readFileSync(opt("homes", ""), "utf8")) as Record<string, Home[]>) : undefined;
for (const id of opt("maps", "meadow-01,hollowwood-01,thunder-plateau-01").split(",")) {
  const { image, world } = mapImage(id);
  const H = Math.round((W * world[1]) / world[0]);
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", `${ROOT}/${image}`, "-vf", `scale=${W}:${H}`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 2 ** 28 });
  if (r.status !== 0 || r.stdout.length !== W * H * 3) throw new Error(`อ่าน ${image} ไม่ได้: ${r.stderr}`);
  const px = Buffer.from(r.stdout);
  // แผนที่จางลงให้เห็นจุดชัด
  for (let i = 0; i < px.length; i++) px[i] = Math.round(px[i]! * 0.6);
  const s = W / world[0];
  const blend = (x: number, y: number, [cr, cg, cb]: readonly [number, number, number], a: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    px[i] = px[i]! + (cr - px[i]!) * a;
    px[i + 1] = px[i + 1]! + (cg - px[i + 1]!) * a;
    px[i + 2] = px[i + 2]! + (cb - px[i + 2]!) * a;
  };
  const disc = (cx: number, cy: number, rad: number, c: readonly [number, number, number], a: number) => {
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) if (Math.hypot(x - cx, y - cy) <= rad) blend(x, y, c, a);
  };
  const homes = (saved?.[id] ?? (await homesOf(id))).filter((h) => !args.includes("--packs-only") || !h.loose);
  if (args.includes("--roads")) {
    const { FIELD_NO_PACK, FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
    const { MEADOW_ROADS } = await import("../packages/shared/src/data/meadow-roads.ts");
    for (const r of id === "meadow-01" ? MEADOW_ROADS : FIELD_ROADS[id] ?? []) {
      for (let i = 1; i < r.line.length; i++) {
        const [a, b] = [r.line[i - 1]!, r.line[i]!];
        const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * s));
        for (let k = 0; k <= n; k++) disc((a[0] + ((b[0] - a[0]) * k) / n) * s, (a[1] + ((b[1] - a[1]) * k) / n) * s, 1, [255, 230, 60], 0.8);
      }
    }
    for (const [x0, y0, x1, y1] of FIELD_NO_PACK[id] ?? []) {
      for (let x = x0 * s; x <= x1 * s; x++) for (const y of [y0 * s, y1 * s]) blend(Math.round(x), Math.round(y), [255, 70, 70], 1);
      for (let y = y0 * s; y <= y1 * s; y++) for (const x of [x0 * s, x1 * s]) blend(Math.round(x), Math.round(y), [255, 70, 70], 1);
    }
  }
  if (args.includes("--cells")) {
    for (let x = 0; x < world[0]; x += CELL.w) for (let y = 0; y < H; y++) blend(Math.round(x * s), y, [255, 255, 255], 0.35);
    for (let y = 0; y < world[1]; y += CELL.h) for (let x = 0; x < W; x++) blend(x, Math.round(y * s), [255, 255, 255], 0.35);
  }
  const PACK = [255, 150, 30] as const;
  const LOOSE = [60, 220, 255] as const;
  for (const h of homes) disc(h.x * s, h.y * s, h.wander * s, h.loose ? LOOSE : PACK, 0.16);
  for (const h of homes) {
    disc(h.x * s, h.y * s, 5.5, [0, 0, 0], 0.9);
    disc(h.x * s, h.y * s, 4, h.loose ? LOOSE : PACK, 1);
  }
  const bx = 12;
  const by = H - 12 - Math.round(VIEW.h * s);
  for (let x = bx; x <= bx + VIEW.w * s; x++) for (const y of [by, by + Math.round(VIEW.h * s)]) for (const d of [0, 1]) blend(Math.round(x), y + d, [255, 255, 255], 1);
  for (let y = by; y <= by + VIEW.h * s; y++) for (const x of [bx, bx + Math.round(VIEW.w * s)]) for (const d of [0, 1]) blend(x + d, Math.round(y), [255, 255, 255], 1);
  const file = path.join(OUT, `${id}${args.includes("--packs-only") || saved ? "-before" : ""}.png`);
  writeFileSync(file, png(px, W, H));
  console.log(`${file} · ฝูง ${homes.filter((h) => !h.loose).length} (ส้ม) · เดี่ยว ${homes.filter((h) => h.loose).length} (ฟ้า)`);
}
