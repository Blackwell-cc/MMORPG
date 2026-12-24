// (G6.95 แชมป์ ทีม G 25 ธ.ค. 2026) จัดมอนเป็นฝูงในแมพฟาร์ม (ต่อจากทุ่งใบอ่อน G6.92) แล้วเขียน packages/shared/src/data/farm-packs-data.ts
// ไม่สุ่ม ผลเดิมทุกครั้ง · ต้องรันใหม่เมื่อแผนที่ ถนน (tools/roads/*.json → field-roads.ts) หรือจุดของ Codex เปลี่ยน
//
//   node --import tsx tools/map-packs-plan.mts            คำนวณทุกแมพที่มีถนนใน FIELD_ROADS และอยู่ใน FARM_CROWD แล้วเขียนไฟล์
//   node --import tsx tools/map-packs-plan.mts --check    คำนวณแล้วเทียบกับไฟล์ ไม่เขียน (ต่างกัน = exit 1)
//
// ที่วางได้ = ร่วมทุกชุดสวิตช์แผนที่ (openReports ตาราง 20 px แบบ tools/farm-crowd-plan.mts) · จุดเดิมของ Codex ตำแหน่งที่ห้องวาง (planYoungleaf)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openReports, type OpenReport } from "./farm-crowd-plan.mts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = `${ROOT}/packages/shared/src/data/farm-packs-data.ts`;

/** แมพที่จัดฝูงได้: มีถนนแล้ว และเป็นแมพฟาร์มที่มีจุดของ Codex */
export async function packedMapIds(): Promise<string[]> {
  const { FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
  const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
  return Object.keys(FIELD_ROADS).filter((id) => FARM_CROWD[id]).sort();
}

/** ฝูงของแมพนี้ (คำนวณใหม่จากแผนที่ ถนน และจุดของ Codex) · reports = openReports(mapId, 20) ที่คำนวณไว้แล้ว (การทดสอบใช้ซ้ำ) */
export async function planMapPacks(mapId: string, reports: OpenReport[] = openReports(mapId, 20)) {
  const { planPacks } = await import("../packages/shared/src/data/field-packs.ts");
  const { farmPackInput } = await import("../packages/shared/src/data/farm-packs.ts");
  const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
  const maps = await import("../packages/shared/src/data/maps.ts");
  // ผังของแมพตามรหัส (MAP_LAYOUTS มีเฉพาะแมพที่สวิตช์เปิด)
  const layout = ({ "hollowwood-01": maps.HOLLOWWOOD_01, "forest-stairs-01": maps.FOREST_STAIRS, "watchtower-01": maps.WATCHTOWER, "caravan-camp-01": maps.CARAVAN_CAMP, "windmill-bluff-01": maps.WINDMILL_BLUFF, "amber-root-01": maps.AMBER_ROOT } as Record<string, import("../packages/shared/src/data/maps.ts").MapLayout | undefined>)[mapId];
  if (!layout) throw new Error(`ไม่รู้จักผังของ ${mapId}`);
  const farm = FARM_CROWD[mapId]!;
  const live = reports.find((r) => r.set === "live")!;
  const sets = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
  const entrance = layout.links!.find((l) => l.id === farm.entrance)!.arrive;
  const input = farmPackInput({ width: layout.width, height: layout.height }, farm.rules.edge, (p) => sets.every((s) => s.has(`${p.x},${p.y}`)), live.old, entrance, FIELD_ROADS[mapId]!);
  return { packs: planPacks(input), old: live.old };
}

function packText(id: string, p: { id: string; key: string; level: number; x: number; y: number; members: readonly { id: string; key: string; level: number; x: number; y: number }[] }): string {
  const m = p.members.map((s) => `      { id: "${s.id}", key: "${s.key}", level: ${s.level}, x: ${s.x}, y: ${s.y} },`).join("\n");
  return `    { id: "${p.id}", key: "${p.key}", level: ${p.level}, x: ${p.x}, y: ${p.y}, members: [\n${m}\n    ] },`;
}

async function main(): Promise<void> {
  const check = process.argv.includes("--check");
  const lines = [
    `// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.95) · ห้ามแก้มือ รันใหม่เมื่อแผนที่ ถนน หรือจุดของ Codex เปลี่ยน`,
    `// ฝูงมอนของแมพฟาร์ม: แต่ละฝูง 3–5 ตัว · จุดเดิมของ Codex ใช้รหัสเดิม (ชนิด เลเวลเดิม) · ตัวใหม่ x1, x2, ...`,
    `// ห้องอ่านผ่าน farm-crowd.ts (ตัวใหม่ = sites · จุดเดิม = moved) · กติกาและตัววางอยู่ farm-packs.ts`,
    `import type { Pack } from "./field-packs.ts";`,
    ``,
    `export const FARM_PACKS: Readonly<Record<string, readonly Pack[]>> = {`,
  ];
  for (const id of await packedMapIds()) {
    const { packs, old } = await planMapPacks(id);
    const n = packs.reduce((t, p) => t + p.members.length, 0);
    const sizes = new Map<number, number>();
    for (const p of packs) sizes.set(p.members.length, (sizes.get(p.members.length) ?? 0) + 1);
    const sizeText = [...sizes].sort((a, b) => a[0] - b[0]).map(([s, c]) => `${s} ตัว × ${c}`).join(" · ");
    lines.push(`  // ${id}: ${n} ตัว (จุดเดิมของ Codex ${old.length} + ตัวใหม่ ${n - old.length}) ใน ${packs.length} ฝูง · ${sizeText}`);
    lines.push(`  "${id}": [`, ...packs.map((p) => packText(id, p)), `  ],`);
    console.error(`${id}: ${n} ตัว ${packs.length} ฝูง (${sizeText})`);
  }
  lines.push(`};`, ``);
  const text = lines.join("\n");
  if (check) {
    const now = readFileSync(OUT, "utf8").replace(/\r\n/g, "\n");
    if (now !== text) {
      console.error(`farm-packs-data.ts ไม่ตรงผลคำนวณ: รัน node --import tsx tools/map-packs-plan.mts`);
      process.exit(1);
    }
    console.error("farm-packs-data.ts ตรงผลคำนวณ");
    return;
  }
  writeFileSync(OUT, text);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
