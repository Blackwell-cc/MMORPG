// (G6.95 แชมป์ ทีม G 25 ธ.ค. 2026) จัดมอนเป็นฝูงในแมพฟาร์ม (ต่อจากทุ่งใบอ่อน G6.92) แล้วเขียน packages/shared/src/data/farm-packs-data.ts
// (รอบ 3) แมพว่าง (wild-crowd.ts) เขียน packages/shared/src/data/wild-packs-data.ts
// ไม่สุ่ม ผลเดิมทุกครั้ง · ต้องรันใหม่เมื่อแผนที่ ถนน (tools/roads/*.json → field-roads.ts) จุดของ Codex หรือจุดเดิมของแมพว่างเปลี่ยน
//
//   node --import tsx tools/map-packs-plan.mts            คำนวณทุกแมพที่มีถนนใน FIELD_ROADS และอยู่ใน FARM_CROWD หรือ WILD_CROWD แล้วเขียนไฟล์
//   node --import tsx tools/map-packs-plan.mts --check    คำนวณแล้วเทียบกับไฟล์ ไม่เขียน (ต่างกัน = exit 1)
//
// ที่วางได้ = ร่วมทุกชุดสวิตช์แผนที่ (openReports ตาราง 20 px แบบ tools/farm-crowd-plan.mts) และนอกกรอบห้ามฝูง (FIELD_NO_PACK รอบ 4)
// จุดเดิม: แมพฟาร์ม = จุดของ Codex ตำแหน่งที่ห้องวาง (planYoungleaf) · แมพว่าง = จุดที่วางไว้ตอน G6.79 (WILD_CROWD[แมพ].seeds)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openReports, type OpenReport } from "./farm-crowd-plan.mts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = { farm: `${ROOT}/packages/shared/src/data/farm-packs-data.ts`, wild: `${ROOT}/packages/shared/src/data/wild-packs-data.ts` } as const;

/** แมพที่จัดฝูงได้: มีถนนแล้ว และเป็นแมพฟาร์ม (มีจุดของ Codex) หรือแมพว่าง */
export async function packedMapIds(kind?: "farm" | "wild"): Promise<string[]> {
  const { FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
  const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { WILD_CROWD } = await import("../packages/shared/src/data/wild-crowd.ts");
  return Object.keys(FIELD_ROADS).filter((id) => (kind !== "wild" && FARM_CROWD[id]) || (kind !== "farm" && WILD_CROWD[id])).sort();
}

/** ฝูงของแมพนี้ (คำนวณใหม่จากแผนที่ ถนน และจุดเดิม) · reports = openReports(mapId, 20) ที่คำนวณไว้แล้ว (การทดสอบใช้ซ้ำ) */
export async function planMapPacks(mapId: string, reports: OpenReport[] = openReports(mapId, 20)) {
  const { planPacks } = await import("../packages/shared/src/data/field-packs.ts");
  const { farmPackInput, outsideNoPack, planWildPacks } = await import("../packages/shared/src/data/farm-packs.ts");
  const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { WILD_CROWD } = await import("../packages/shared/src/data/wild-crowd.ts");
  const { FIELD_NO_PACK, FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
  const maps = await import("../packages/shared/src/data/maps.ts");
  // ผังของแมพตามรหัส (MAP_LAYOUTS มีเฉพาะแมพที่สวิตช์เปิด)
  const layout = ({
    "hollowwood-01": maps.HOLLOWWOOD_01, "forest-stairs-01": maps.FOREST_STAIRS, "watchtower-01": maps.WATCHTOWER,
    "caravan-camp-01": maps.CARAVAN_CAMP, "windmill-bluff-01": maps.WINDMILL_BLUFF, "amber-root-01": maps.AMBER_ROOT,
    "crystal-cavern-01": maps.CRYSTAL_CAVERN, "thunder-plateau-01": maps.THUNDER_PLATEAU, "embercliff-flats-01": maps.EMBERCLIFF_FLATS,
    "ironwhorl-quarry-01": maps.IRONWHORL_QUARRY, "spirit-wreck-01": maps.SPIRIT_WRECK, "frostglass-basin-01": maps.FROSTGLASS_BASIN,
    "shadowveil-pavilion-01": maps.SHADOWVEIL_PAVILION,
  } as Record<string, import("../packages/shared/src/data/maps.ts").MapLayout | undefined>)[mapId];
  if (!layout) throw new Error(`ไม่รู้จักผังของ ${mapId}`);
  const sets = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
  // (รอบ 4) นอกกรอบห้ามฝูง (สิ่งของใหญ่ที่ collision ยังเดินผ่านได้) ขยายด้วยระยะเดินเล่น
  const clear = outsideNoPack(FIELD_NO_PACK[mapId]);
  const open = (p: { x: number; y: number }) => clear(p) && sets.every((s) => s.has(`${p.x},${p.y}`));
  const world = { width: layout.width, height: layout.height };
  const wild = WILD_CROWD[mapId];
  if (wild) {
    const seeds = wild.seeds ?? wild.sites;
    return { packs: planWildPacks(world, wild.rules.edge, open, seeds, wild.habitats, wild.low, FIELD_ROADS[mapId]!), old: seeds };
  }
  const farm = FARM_CROWD[mapId]!;
  const live = reports.find((r) => r.set === "live")!;
  const entrance = layout.links!.find((l) => l.id === farm.entrance)!.arrive;
  return { packs: planPacks(farmPackInput(world, farm.rules.edge, open, live.old, entrance, FIELD_ROADS[mapId]!)), old: live.old };
}

function packText(p: { id: string; key: string; level: number; x: number; y: number; members: readonly { id: string; key: string; level: number; x: number; y: number }[] }): string {
  const m = p.members.map((s) => `      { id: "${s.id}", key: "${s.key}", level: ${s.level}, x: ${s.x}, y: ${s.y} },`).join("\n");
  return `    { id: "${p.id}", key: "${p.key}", level: ${p.level}, x: ${p.x}, y: ${p.y}, members: [\n${m}\n    ] },`;
}

const HEAD = {
  farm: [
    `// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.95) · ห้ามแก้มือ รันใหม่เมื่อแผนที่ ถนน หรือจุดของ Codex เปลี่ยน`,
    `// ฝูงมอนของแมพฟาร์ม: แต่ละฝูง 3–5 ตัว · จุดเดิมของ Codex ใช้รหัสเดิม (ชนิด เลเวลเดิม) · ตัวใหม่ x1, x2, ...`,
    `// ห้องอ่านผ่าน farm-crowd.ts (ตัวใหม่ = sites · จุดเดิม = moved) · กติกาและตัววางอยู่ farm-packs.ts`,
    `import type { Pack } from "./field-packs.ts";`,
    ``,
    `export const FARM_PACKS: Readonly<Record<string, readonly Pack[]>> = {`,
  ],
  wild: [
    `// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.95) · ห้ามแก้มือ รันใหม่เมื่อแผนที่ ถนน หรือจุดเดิมของแมพว่างเปลี่ยน`,
    `// ฝูงมอนของแมพว่าง: แต่ละฝูง 3–5 ตัว · จุดเดิม (G6.79) ใช้รหัสเดิม (ชนิด เลเวลเดิม) · ตัวใหม่ต่อเลขจากจุดเดิมตัวสุดท้าย`,
    `// ห้องอ่านผ่าน wild-crowd.ts (sites = ทุกตัวของฝูง · seeds = จุดเดิม) · กติกาและตัววางอยู่ farm-packs.ts`,
    `import type { Pack } from "./field-packs.ts";`,
    ``,
    `export const WILD_PACKS: Readonly<Record<string, readonly Pack[]>> = {`,
  ],
} as const;

async function main(): Promise<void> {
  const check = process.argv.includes("--check");
  let bad = false;
  for (const kind of ["farm", "wild"] as const) {
    const lines: string[] = [...HEAD[kind]];
    for (const id of await packedMapIds(kind)) {
      const { packs, old } = await planMapPacks(id);
      const n = packs.reduce((t, p) => t + p.members.length, 0);
      const sizes = new Map<number, number>();
      for (const p of packs) sizes.set(p.members.length, (sizes.get(p.members.length) ?? 0) + 1);
      const sizeText = [...sizes].sort((a, b) => a[0] - b[0]).map(([s, c]) => `${s} ตัว × ${c}`).join(" · ");
      lines.push(`  // ${id}: ${n} ตัว (${kind === "farm" ? "จุดเดิมของ Codex" : "จุดเดิม G6.79"} ${old.length} + ตัวใหม่ ${n - old.length}) ใน ${packs.length} ฝูง · ${sizeText}`);
      lines.push(`  "${id}": [`, ...packs.map(packText), `  ],`);
      console.error(`${id}: ${n} ตัว ${packs.length} ฝูง (${sizeText})`);
    }
    lines.push(`};`, ``);
    const text = lines.join("\n");
    const file = OUT[kind].split("/").pop();
    if (check) {
      if (readFileSync(OUT[kind], "utf8").replace(/\r\n/g, "\n") !== text) {
        console.error(`${file} ไม่ตรงผลคำนวณ: รัน node --import tsx tools/map-packs-plan.mts`);
        bad = true;
      } else console.error(`${file} ตรงผลคำนวณ`);
      continue;
    }
    writeFileSync(OUT[kind], text);
  }
  if (bad) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
