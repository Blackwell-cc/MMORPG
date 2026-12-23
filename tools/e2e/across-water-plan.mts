// (G12.16 แชมป์ 23 ธ.ค.) หาจุดลองกรณี "AUTO ยิงข้ามลำธาร" ให้แน่นอนจากข้อมูลจุดเกิดจริงของทุ่ง (meadowCrowdPlans · G6.76 107 ตัว)
// เงื่อนไขของจุดที่เลือก (ฝั่งตะวันออก ยิงไปฝั่งตะวันตก):
//   - ผู้เล่นยืนบนฝั่งตะวันออก ไม่ชนของ ไม่อยู่บนสะพาน
//   - มอนชนิดที่เลือกทุกตัวในรัศมี AUTO ค่าเริ่ม (15 ม. = 960) อยู่ฝั่งตะวันตก และเส้นตรงถึงผู้เล่นผ่านน้ำ (acrossStream แบบเซิร์ฟเวอร์)
//   - ไม่มีมอนชนิดนี้ฝั่งเดียวกับผู้เล่นภายใน 960 + 200 (เผื่อเดินเตร่) · ตัวที่ใกล้ที่สุดอยู่ในระยะธนู (500) แบบเผื่อเดินเตร่ และมองเห็น (น้ำไม่บังลูกศร)
// ใช้: node --import tsx tools/e2e/across-water-plan.mts [ชนิดมอน|any] [รัศมี AUTO เมตร 5–30 · ค่าเริ่ม 15] [ห่างสะพานอย่างน้อย · ค่าเริ่ม 800] → พิมพ์จุด รหัสมอน และคำสั่งรัน
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { meadowCrowdPlans } from "@upclass/shared/data/meadow-crowd.ts";
import { compileCollision, isBlocked, nearestFree } from "@upclass/shared/rules/collision.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ARCHER_RANGE } from "@upclass/shared/data/archer.ts";
import { FIELD_UNITS_PER_METRE, AUTO_DEFAULT } from "../../packages/client/src/logic/auto-hunt.ts";
import { isWaterProp } from "../../packages/server/src/rooms/config.ts";
import { MEADOW_STREAM, acrossStream } from "../../packages/server/src/rooms/monsters.ts";

const want = process.argv[2] && process.argv[2] !== "any" ? process.argv[2] : undefined;
const WORLD = compileCollision(MEADOW_01);
const SIGHT = compileCollision({ ...MEADOW_01, props: MEADOW_01.props.filter((p) => !isWaterProp(p.id)) });
const METRES = Number(process.argv[3] ?? AUTO_DEFAULT.radius);
const RADIUS = METRES * FIELD_UNITS_PER_METRE;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
// (รอบ 2 · 23 ธ.ค.) มอนต้องอยู่ข้ามน้ำตลอดที่ไล่: ห่างสะพานทุกแห่ง (รอบแรกสะพานห่าง 400 ปูมาถึงผู้เล่นได้)
// และมองเห็นทุกจุดในวงเดินเตร่ (มองไม่เห็น = AUTO เดินเข้าหา อาจอ้อมข้ามสะพานเอง)
const BRIDGE_GAP = Number(process.argv[4] ?? 800);
const bridges: { x0: number; x1: number; y0: number; y1: number }[] = [];
for (const sl of MEADOW_STREAM.slabs) { if (!sl.bridge) continue; const l = bridges.at(-1); if (l && l.y1 === sl.y0) { l.y1 = sl.y1; l.x0 = Math.min(l.x0, sl.x0); l.x1 = Math.max(l.x1, sl.x1); } else bridges.push({ ...sl }); }
const bridgeGap = (p: { x: number; y: number }) => Math.min(...bridges.map((b) => Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1))));
const seesRing = (at: { x: number; y: number }, home: { x: number; y: number }, r: number) =>
  [0, 1, 2, 3, 4, 5, 6, 7].every((i) => { const p = { x: home.x + Math.cos(i * Math.PI / 4) * r, y: home.y + Math.sin(i * Math.PI / 4) * r };
    return lineOfSight(SIGHT, at, p) && MEADOW_STREAM.bankOf(p) === "west" && acrossStream(MEADOW_STREAM, p, at); }) && lineOfSight(SIGHT, at, home);
// จุดบ้านแบบที่ห้องใช้ (FieldRoom: nearestFree ของจุดในแผน)
const mobs = meadowCrowdPlans().map((p) => ({ id: p.id, typeId: p.def.typeId, level: p.def.level, wander: p.def.wanderRadius,
  home: nearestFree(WORLD, p.home.x, p.home.y, p.def.bodyRadius) }));

type Pick = { at: { x: number; y: number }; typeId: string; targets: { id: string; level?: number; d: number; home: { x: number; y: number } }[]; nearest: number; sameSide: number };
const picks: Pick[] = [];
const types = [...new Set(mobs.map((m) => m.typeId))].filter((t) => !want || t === want);
for (const typeId of types) {
  const kind = mobs.filter((m) => m.typeId === typeId);
  for (const m of kind) {
    if (MEADOW_STREAM.bankOf(m.home) !== "west") continue;
    for (let dx = -460; dx <= 460; dx += 20) for (let dy = -460; dy <= 460; dy += 20) {
      const at = { x: Math.round(m.home.x + dx), y: Math.round(m.home.y + dy) };
      if (MEADOW_STREAM.bankOf(at) !== "east" || isBlocked(WORLD, at.x, at.y, PLAYER.bodyRadius)) continue;
      if (bridgeGap(at) < BRIDGE_GAP || bridgeGap(m.home) < BRIDGE_GAP) continue;
      const near = kind.map((k) => ({ k, d: dist(k.home, at) })).sort((a, b) => a.d - b.d);
      const first = near[0]!;
      // ตัวที่ใกล้สุดต้องยิงถึงแม้เดินเตร่ไปไกลสุด และเห็นกัน
      if (first.d + first.k.wander > ARCHER_RANGE - 40 || !seesRing(at, first.k.home, first.k.wander)) continue;
      const inside = near.filter((n) => n.d <= RADIUS + n.k.wander);
      if (!inside.every((n) => MEADOW_STREAM.bankOf(n.k.home) === "west" && acrossStream(MEADOW_STREAM, n.k.home, at) && seesRing(at, n.k.home, n.k.wander))) continue;
      const sameSide = near.filter((n) => MEADOW_STREAM.bankOf(n.k.home) !== "west" && n.d <= RADIUS + 200 + n.k.wander).length;
      if (sameSide) continue;
      picks.push({ at, typeId, nearest: Math.round(first.d), sameSide,
        targets: inside.map((n) => ({ id: n.k.id, level: n.k.level, d: Math.round(n.d), home: { x: Math.round(n.k.home.x), y: Math.round(n.k.home.y) } })) });
    }
  }
}
// ใกล้ลำธารที่สุดของแต่ละชนิด: เลือกตัวที่ใกล้สุดน้อยที่สุด (ยิงถึงแน่นอน) แล้วเป้าน้อยที่สุด (ข้ามครบเร็ว)
picks.sort((a, b) => a.nearest - b.nearest || a.targets.length - b.targets.length);
const best = new Map<string, Pick>();
for (const p of picks) if (!best.has(p.typeId)) best.set(p.typeId, p);
if (!best.size) { console.log(`ไม่พบจุดที่เข้าเงื่อนไข${want ? ` สำหรับ ${want}` : ""}`); process.exit(1); }
for (const p of best.values()) {
  console.log(JSON.stringify({ typeId: p.typeId, spawn: `${p.at.x},${p.at.y}`, nearest: p.nearest, targets: p.targets }));
}
const top = [...best.values()].sort((a, b) => a.nearest - b.nearest)[0]!;
console.log(`สะพานใกล้สุดห่าง ${Math.round(bridgeGap(top.at))} · `);
console.log(`เลือก (รัศมี AUTO ${METRES} ม.): --meadow-spawn ${top.at.x},${top.at.y} · ติ๊กเฉพาะ ${top.typeId} · เป้าข้ามน้ำ ${top.targets.map((t) => `${t.id} Lv${t.level ?? "?"}`).join(", ")}`);
