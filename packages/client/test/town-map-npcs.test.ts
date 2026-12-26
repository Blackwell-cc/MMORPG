// (G9.105 แชมป์) แผนที่เมืองมีหน้าและชื่อ NPC สำคัญ ไม่ทับกัน · (G2.19) ปุ่มเดินไปในแผนที่โลก
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { npcsOnMap } from "@upclass/shared/data/npcs.ts";
import { TOWN_01 } from "@upclass/shared/data/town-01.ts";
import { fitWorldMap, mapPercent, placeNpcs, worldMapMarkers, worldMapNpcs, type Rect } from "../src/logic/world-map.ts";
import { worldMapChrome } from "../src/ui/world-map.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const list = worldMapNpcs(npcsOnMap("town-01"));
const cross = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

test("G9.105 ทุกคนที่คุยได้และกระดานภารกิจขึ้นแผนที่ พร้อมหน้าที่และภาพหน้าที่มีไฟล์จริง · ยามไม่ขึ้น", () => {
  const usable = npcsOnMap("town-01").filter((n) => n.role !== "ambient");
  assert.deepEqual(list.map((n) => n.id).sort(), usable.map((n) => n.id).sort());
  assert.deepEqual(list.find((n) => n.id === "smith"), { id: "smith", name: "บรอน", job: "ช่างตีเหล็ก", x: 1390, y: 1720, face: "smith" });
  assert.equal(list.find((n) => n.id === "quest-board")!.job, "");
  for (const n of list) if (n.face !== "board") assert.ok(existsSync(new URL(`../public/art/v81/npc/portraits/${n.face}.webp`, import.meta.url)), n.id);
  assert.deepEqual(worldMapNpcs(npcsOnMap("meadow-01")), []);
});

test("G9.105 จอ 1366×768 และ 1920×1080: หน้า ชื่อ และป้ายสถานที่ไม่ทับกัน และอยู่ในแผนที่", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080]] as const) {
    const port = fitWorldMap(w, h, TOWN_01.width / TOWN_01.height, { fill: 0.95, chrome: worldMapChrome(w, h).chrome, maxWidth: Math.min(1600, w * 0.95 - 36) });
    const at = (p: { x: number; y: number }) => { const q = mapPercent(p, TOWN_01); return { x: (q.left / 100) * port.width, y: (q.top / 100) * port.height }; };
    const marks = worldMapMarkers(TOWN_01).map((m) => {
      const p = at(m), tw = m.name.length * 8 + 22, th = 28;
      return { above: { x: p.x - tw / 2, y: p.y - 13 - th, w: tw, h: th }, below: { x: p.x - tw / 2, y: p.y + 15, w: tw, h: th }, pin: { x: p.x - 9, y: p.y - 9, w: 18, h: 18 }, canFlip: !m.exit, flipped: false };
    });
    const people = list.map((n) => ({ at: at(n), name: { w: Math.max(n.name.length * 7.5, n.job.length * 6) + 12, h: n.job ? 33 : 19 } }));
    const size = 32, out = placeNpcs(port, people, marks, size);
    const boxes = list.flatMap((n, i) => [
      { id: `${n.id} หน้า`, x: out.faces[i]!.x - size / 2, y: out.faces[i]!.y - size / 2, w: size, h: size },
      { id: `${n.id} ชื่อ`, ...out.names[i]!, ...people[i]!.name },
    ]);
    const tags = marks.map((m, i) => { const t = out.tags[i]!, r = t.below ? m.below : m.above; return { ...r, x: r.x + t.dx }; });
    for (const [i, a] of boxes.entries()) {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= port.width && a.y + a.h <= port.height, `${w}: ${a.id} อยู่ในแผนที่`);
      for (const b of boxes.slice(i + 1)) assert.ok(cross(a, b) < 1, `${w}: ${a.id} ทับ ${b.id}`);
      for (const [k, t] of tags.entries()) assert.ok(cross(a, t) < 1, `${w}: ${a.id} ทับป้าย ${worldMapMarkers(TOWN_01)[k]!.name}`);
    }
    for (const [i, p] of people.entries()) assert.ok(Math.hypot(out.faces[i]!.x - p.at.x, out.faces[i]!.y - p.at.y) <= 20, `${list[i]!.id} ไม่ขยับไกลจากที่ยืนจริง`);
  }
});

test("G2.19 การ์ดเขตในแผนที่โลกมีปุ่มเดินไป ใช้ทางเดินเดียวกับคลิกขวา และปิดแผนที่เมื่อเริ่มเดิน", () => {
  const atlas = src("ui/atlas.ts");
  assert.match(atlas, /class="ua-walk-go"[^>]*>เดินไป/);
  assert.match(atlas, /\.ua-walk-go"\)\?\.addEventListener\("click",\(\)=>this\.walk\(k\)\)/);
  assert.match(atlas, /if\(inside\(k\)\)this\.walk\(k\);/);
  assert.match(atlas, /if\(path\.length>1&&this\.travel\(path\.map\(key=>ids\[key\]\)\)\)this\.close\(\);/);
});
