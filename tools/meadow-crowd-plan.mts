// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) คำนวณจุดเกิดมอนเพิ่มของทุ่งใบอ่อน (MEADOW_CROWD_SITES) จากแผนที่จริง
// พิมพ์รายการจุดตายตัวออกหน้าจอ แล้ววางลง packages/shared/src/data/meadow-crowd.ts เอง (ไม่สุ่ม ผลเดิมทุกครั้ง)
// ต้องรันใหม่เมื่อแผนที่ทุ่งหรือจุดของเควสหลักเปลี่ยน · test/rooms/meadow-crowd.test.ts ตรวจกติกาเดียวกันกับรายการที่วางแล้ว
//
//   node --import tsx tools/meadow-crowd-plan.mts            รายการ + ตารางนับต่อช่อง
//
// กติกา (ค่าตั้งต้นที่หัวหน้าเลือก 23 ธ.ค.):
//   ช่อง 960×720 ทุกช่องที่เดินถึงได้มีมอนอย่างน้อย 2 ตัว (นับรวม 32 จุดของเควสหลักที่ไม่แตะ) · รวมราว 100–120
//   ไม่ทับน้ำ ต้นไม้ หิน (มีที่ว่างรอบตัว) · ไม่อยู่ใต้พุ่มต้นไม้และในแถบป่ารอบแมพ · เดินถึงได้จากประตูหมู่บ้าน · ห่างประตูและจุดโผล่ · นอกวงปลอดภัยของจุดเกิดผู้เล่น
//   เลเวลตามระยะและทิศแบบจุดเดิม: ใกล้จุดเดิมใช้ค่าเฉลี่ยถ่วงระยะของจุดเดิม · ไกลออกไปขึ้นตามระยะจากประตูหมู่บ้าน (ขอบแมพสูงกว่า)
//   ชนิด: ใกล้ประตูหมู่บ้านสลับสไลม์ใบไม้ (บทสอนล่าแรก) กับเห็ด Lv ไม่เกิน 3 (เควสหลักแรก) · ที่อื่นเป็นชนิดที่มีจุดเดิมอยู่ใกล้ที่สุดและมีเลเวลนั้น
import { MAIN_QUEST_SITES } from "../packages/shared/src/data/main-quests.ts";
import { MEADOW_LEVEL_PROFILES } from "../packages/shared/src/data/meadow-levels.ts";
import { MEADOW_CROWD_RULES, meadowCell, meadowCellWant, meadowOpenGround, meadowStart, type MeadowSite } from "../packages/shared/src/data/meadow-crowd.ts";
import { currentFieldRoomConfig } from "../packages/server/src/rooms/config.ts";

const R = MEADOW_CROWD_RULES;
const world = currentFieldRoomConfig().collision;
const open = meadowOpenGround(world);
const old: readonly MeadowSite[] = MAIN_QUEST_SITES;
const levelsOf = (key: string): number[] => (MEADOW_LEVEL_PROFILES as Record<string, readonly { level: number }[]>)[key]!.map((r) => r.level);
const KEYS = Object.keys(MEADOW_LEVEL_PROFILES);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** ที่วางได้ (ตาราง 40 px) */
const spots: { x: number; y: number }[] = [];
for (let y = R.edge.top; y <= world.height - R.edge.bottom; y += 40) {
  for (let x = R.edge.side; x <= world.width - R.edge.side; x += 40) {
    if (open({ x, y })) spots.push({ x, y });
  }
}

/** เลเวลที่จุด p: ใกล้จุดเดิม = เฉลี่ยถ่วงระยะ · ไกล = ตามระยะจากจุดโผล่ประตูหมู่บ้าน · ผสมกันในช่วงกลาง */
function levelAt(p: { x: number; y: number }): number {
  const start = meadowStart();
  const byDistance = 1 + Math.max(0, dist(p, start) - R.levelFlatPx) / R.levelPerPx;
  let wsum = 0;
  let lsum = 0;
  let nearest = Infinity;
  for (const s of old) {
    const d = Math.max(1, dist(p, s));
    nearest = Math.min(nearest, d);
    const w = 1 / (d * d);
    wsum += w;
    lsum += w * s.level;
  }
  const t = Math.min(1, Math.max(0, (nearest - R.blendFromPx) / R.blendOverPx));
  return Math.min(12, Math.max(1, Math.round((1 - t) * (lsum / wsum) + t * byDistance)));
}

/** ใกล้ประตูหมู่บ้าน: สลับสไลม์ใบไม้ (บทสอนล่าแรก) กับเห็ดปุ๊กปิ๊ก Lv ไม่เกิน 3 (เควสหลักแรก puffcap Lv 2–3) เริ่มที่สไลม์ */
let nearCount = 0;
function kindAt(p: { x: number; y: number }, level: number): { key: string; level: number } {
  if (level <= 1) return { key: "leaf-slime", level };
  if (dist(p, meadowStart()) < R.slimeNearPx && level <= 4) {
    return nearCount++ % 2 === 0 ? { key: "leaf-slime", level } : { key: "puffcap", level: Math.min(level, 3) };
  }
  return { key: keyAt(p, level), level };
}

/** ชนิดที่มีจุดเดิมอยู่ใกล้ที่สุดและมีแถวเลเวลนี้ (คงโซนเดิม: ปูทางเหนือ ด้วงกลางตะวันตก กอบลินตะวันตก) */
function keyAt(p: { x: number; y: number }, level: number): string {
  let best = "";
  let bestD = Infinity;
  for (const key of KEYS) {
    if (!levelsOf(key).includes(level)) continue;
    for (const s of old) if (s.key === key && dist(p, s) < bestD) [best, bestD] = [key, dist(p, s)];
  }
  return best;
}

const cols = Math.ceil(world.width / R.cellW);
const rows = Math.ceil(world.height / R.cellH);
const placed: MeadowSite[] = [];
const all = (): { x: number; y: number }[] => [...old, ...placed];
const cells: { c: number; r: number; inCell: { x: number; y: number }[] }[] = [];
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ c, r, inCell: spots.filter((p) => meadowCell(p).col === c && meadowCell(p).row === r) });
// ช่องที่ที่ว่างน้อยวางก่อน (เท่ากันตามแถว) ช่องใหญ่ข้างๆ จึงไม่กินที่ของช่องเล็ก
const order = [...cells].sort((a, b) => a.inCell.length - b.inCell.length || a.r - b.r || a.c - b.c);
const cellText = new Map<string, string>();
let n = 0;
for (const { c, r, inCell } of order) {
  {
    const have = old.filter((s) => meadowCell(s).col === c && meadowCell(s).row === r).length;
    const walkable = inCell.length >= R.walkableSpots;
    const want = walkable ? meadowCellWant(c, r) : 0;
    let added = 0;
    while (walkable && have + added < want) {
      // จุดที่ห่างมอนทุกตัวมากที่สุด (เท่ากันเลือกตัวแรกตามลำดับตาราง)
      let best: { x: number; y: number } | undefined;
      let bestD = -1;
      for (const p of inCell) {
        const d = Math.min(...all().map((q) => dist(p, q)));
        if (d > bestD) [best, bestD] = [p, d];
      }
      if (!best || bestD < R.minSpacing) break;
      const kind = kindAt(best, levelAt(best));
      placed.push({ id: `x${++n}`, key: kind.key, level: kind.level, x: best.x, y: best.y });
      added++;
    }
    cellText.set(`${c},${r}`, `${walkable ? "" : "~"}${have}+${added}`.padStart(5));
  }
}
placed.sort((a, b) => meadowCell(a).row - meadowCell(b).row || meadowCell(a).col - meadowCell(b).col || a.y - b.y || a.x - b.x);
placed.forEach((s, i) => (s.id = `x${i + 1}`));
const report = Array.from({ length: rows }, (_, r) => `row ${r}: ${Array.from({ length: cols }, (_, c) => cellText.get(`${c},${r}`)).join(" ")}`);

console.log(`export const MEADOW_CROWD_SITES: readonly MeadowSite[] = [`);
for (const s of placed) console.log(`  { id: "${s.id}", key: "${s.key}", level: ${s.level}, x: ${s.x}, y: ${s.y} },`);
console.log(`];`);
console.log(`\n// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม ${old.length}+${placed.length} = ${old.length + placed.length}`);
for (const l of report) console.log(`// ${l}`);
const byKey = new Map<string, number>();
for (const s of placed) byKey.set(`${s.key} Lv${s.level}`, (byKey.get(`${s.key} Lv${s.level}`) ?? 0) + 1);
console.log(`// เพิ่มตามชนิด: ${[...byKey].sort().map(([k, v]) => `${k}×${v}`).join(", ")}`);
