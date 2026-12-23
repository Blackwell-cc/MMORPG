// (G12.16 แชมป์ 23 ธ.ค.) หาจุดลองกรณี "AUTO ยิงข้ามลำธาร" ให้แน่นอนจากข้อมูลจุดเกิดจริงของทุ่ง (meadowCrowdPlans · G6.76 107 ตัว)
// เงื่อนไขของจุดที่เลือก (ฝั่งตะวันออก ยิงไปฝั่งตะวันตก):
//   - ผู้เล่นยืนบนฝั่งตะวันออก ไม่ชนของ ไม่อยู่บนสะพาน
//   - มอนชนิดที่เลือกทุกตัวในรัศมี AUTO ค่าเริ่ม (15 ม. = 960) อยู่ฝั่งตะวันตก และเส้นตรงถึงผู้เล่นผ่านน้ำ (acrossStream แบบเซิร์ฟเวอร์)
//   - ไม่มีมอนชนิดนี้ฝั่งเดียวกับผู้เล่นภายใน 960 + 200 (เผื่อเดินเตร่) · ตัวที่ใกล้ที่สุดอยู่ในระยะธนู (500) แบบเผื่อเดินเตร่ และมองเห็น (น้ำไม่บังลูกศร)
// ใช้: node --import tsx tools/e2e/across-water-plan.mts [ชนิดมอน] [รัศมี AUTO เป็นเมตร 5–30 · ค่าเริ่ม 15] → พิมพ์จุด รหัสมอน และคำสั่งรัน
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
      const near = kind.map((k) => ({ k, d: dist(k.home, at) })).sort((a, b) => a.d - b.d);
      const first = near[0]!;
      // ตัวที่ใกล้สุดต้องยิงถึงแม้เดินเตร่ไปไกลสุด และเห็นกัน
      if (first.d + first.k.wander > ARCHER_RANGE - 40 || !lineOfSight(SIGHT, at, first.k.home)) continue;
      const inside = near.filter((n) => n.d <= RADIUS + n.k.wander);
      if (!inside.every((n) => MEADOW_STREAM.bankOf(n.k.home) === "west" && acrossStream(MEADOW_STREAM, n.k.home, at))) continue;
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
console.log(`เลือก (รัศมี AUTO ${METRES} ม.): --meadow-spawn ${top.at.x},${top.at.y} · ติ๊กเฉพาะ ${top.typeId} · เป้าข้ามน้ำ ${top.targets.map((t) => `${t.id} Lv${t.level ?? "?"}`).join(", ")}`);
