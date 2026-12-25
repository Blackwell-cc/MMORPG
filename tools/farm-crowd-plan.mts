// (G6.78 แชมป์ ทีม H 23 ธ.ค. 2026) คำนวณจุดเกิดมอนเพิ่มของแมพฟาร์ม (FARM_CROWD ใน packages/shared/src/data/farm-crowd.ts)
// พิมพ์รายการจุดตายตัวออกหน้าจอ แล้ววางลงไฟล์นั้นเอง (ไม่สุ่ม ผลเดิมทุกครั้ง) · ต้องรันใหม่เมื่อแผนที่หรือจุดของ Codex เปลี่ยน
//
//   node --import tsx tools/farm-crowd-plan.mts hollowwood-01 [--json ไฟล์]     รายการ + ตารางนับต่อช่อง
//   (G6.79) แมพว่าง (WILD_CROWD ใน wild-crowd.ts) ใช้คำสั่งเดียวกัน เช่น pollen-bells-01 · ไม่มีจุดเดิม ชนิดและเลเวลจากถิ่นที่ตั้งเอง
//   (G6.95) แมพที่จัดมอนเป็นฝูงแล้ว (FARM_CROWD[แมพ].packed) ใช้ tools/map-packs-plan.mts · ตัวนี้ยังให้ openReports กับตัวนั้น
//
// สวิตช์แผนที่ (west-access.ts) เปลี่ยนประตูและของประกอบบางชิ้น รายการจุดเดียวต้องใช้ได้ทุกชุด จึงคำนวณที่วางได้
// แยกใน process ลูกทีละชุด (ไม่เปิด · ชุดของลิงก์ออนไลน์ 23 ธ.ค. · เปิดทุกแมพ) แล้วใช้เฉพาะจุดที่วางได้ทุกชุด
// จุดเดิมของ Codex คิดตำแหน่งแบบเดียวกับห้อง (planYoungleaf) ด้วยชุดของลิงก์ออนไลน์
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** สวิตช์แผนที่ทุกตัวใน west-access.ts */
export const MAP_SWITCHES: readonly string[] = [
  ...new Set([...readFileSync(`${ROOT}/packages/shared/src/data/west-access.ts`, "utf8").matchAll(/process\.env\.(UPCLASS_[A-Z0-9_]+)/g)].map((m) => m[1]!)),
].sort();

/** ลิงก์ออนไลน์ 23 ธ.ค. (/health c62ce841): 15 แมพ · สวิตช์ที่ปิดอยู่ */
const LIVE_OFF = new Set(["UPCLASS_BELL_PINES", "UPCLASS_PLUM_RIDGE", "UPCLASS_SUN_RUINS", "UPCLASS_WILDWOOD", "UPCLASS_POLLEN_BELLS", "UPCLASS_MOON_MIRROR", "UPCLASS_WIND_RISE"]);

/** ชุดสวิตช์ที่ต้องใช้ได้: ไม่เปิดเลย (ค่าตอนทดสอบ) · ลิงก์ออนไลน์ · เปิดทุกแมพ */
export const SWITCH_SETS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  none: Object.fromEntries(MAP_SWITCHES.map((n) => [n, "0"])),
  live: Object.fromEntries(MAP_SWITCHES.map((n) => [n, LIVE_OFF.has(n) ? "0" : "1"])),
  all: Object.fromEntries(MAP_SWITCHES.map((n) => [n, "1"])),
};

export interface OpenReport {
  set: string;
  spots: [number, number][];
  old: { id: string; key: string; level: number; x: number; y: number }[];
  links: { id: string; to: string | null; reached: boolean }[];
  props: number;
}

/** (process ลูก) ที่วางได้ (ตาราง grid px · (G6.95) ฝูงใช้ 20) จุดเดิม และประตูของแมพนี้ ด้วยสวิตช์ของ process นี้ */
async function openReport(mapId: string, set: string, grid = 40): Promise<OpenReport> {
  const maps = await import("../packages/shared/src/data/maps.ts");
  const fm = await import("../packages/shared/src/data/forest-monsters.ts");
  const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { WILD_CROWD } = await import("../packages/shared/src/data/wild-crowd.ts");
  const { crowdSpots, openGround, reachFrom } = await import("../packages/shared/src/data/field-crowd.ts");
  const { compileCollision } = await import("../packages/shared/src/rules/collision.ts");
  const { planYoungleaf } = await import("../packages/server/src/rooms/spawns.ts");
  const table = {
    "hollowwood-01": [maps.HOLLOWWOOD_01, fm.FOREST_SITES],
    "forest-stairs-01": [maps.FOREST_STAIRS, fm.STAIRS_SITES],
    "watchtower-01": [maps.WATCHTOWER, fm.TOWER_SITES],
    "caravan-camp-01": [maps.CARAVAN_CAMP, fm.CAMP_SITES],
    "windmill-bluff-01": [maps.WINDMILL_BLUFF, fm.MILL_SITES],
    "amber-root-01": [maps.AMBER_ROOT, fm.AMBER_SITES],
    // (G6.79) แมพว่าง: ไม่มีจุดเดิม
    "crystal-cavern-01": [maps.CRYSTAL_CAVERN, []],
    "pollen-bells-01": [maps.POLLEN, []],
    "wind-rise-01": [maps.WIND_RISE, []],
    "bell-pines-01": [maps.BELL_PINES, []],
    "moon-mirror-01": [maps.MOON_MIRROR, []],
    "plum-ridge-01": [maps.PLUM_RIDGE, []],
    "sun-ruins-01": [maps.SUN_RUINS, []],
    "wildwood-01": [maps.WILDWOOD, []],
    "thunder-plateau-01": [maps.THUNDER_PLATEAU, []],
    "embercliff-flats-01": [maps.EMBERCLIFF_FLATS, []],
    "ironwhorl-quarry-01": [maps.IRONWHORL_QUARRY, []],
    "spirit-wreck-01": [maps.SPIRIT_WRECK, []],
    "frostglass-basin-01": [maps.FROSTGLASS_BASIN, []],
    "shadowveil-pavilion-01": [maps.SHADOWVEIL_PAVILION, []],
  } as const;
  const [layout, codex] = table[mapId as keyof typeof table];
  const farm = FARM_CROWD[mapId] ?? WILD_CROWD[mapId]!;
  const world = compileCollision(layout);
  const entrance = layout.links!.find((l) => l.id === farm.entrance)!;
  const open = openGround(layout, world, farm.rules, entrance.arrive);
  const reach = reachFrom(world, entrance.arrive);
  return {
    set,
    spots: crowdSpots(world, farm.rules, open, grid).map((p) => [p.x, p.y]),
    old: planYoungleaf(world, layout.spawn, codex).map((p) => ({ id: p.id, key: p.def.codexKey!, level: p.def.level!, x: p.home.x, y: p.home.y })),
    links: (layout.links ?? []).map((l) => ({ id: l.id, to: l.to, reached: reach(l.arrive.x, l.arrive.y) })),
    props: layout.props.length,
  };
}

/** ให้ process ลูกคำนวณ openReport ของทุกชุดสวิตช์ */
export function openReports(mapId: string, grid = 40): OpenReport[] {
  return Object.entries(SWITCH_SETS).map(([set, env]) => {
    const r = spawnSync(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), "--open", mapId, set, String(grid)], {
      cwd: ROOT, env: { ...process.env, ...env }, encoding: "utf8", maxBuffer: 64 << 20,
    });
    if (r.status !== 0) throw new Error(`${mapId} ${set}: ${r.stderr}`);
    return JSON.parse(r.stdout) as OpenReport;
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args[0] === "--open") {
    process.stdout.write(JSON.stringify(await openReport(args[1]!, args[2]!, Number(args[3] ?? 40))));
    return;
  }
  const mapId = args[0]!;
  {
    const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
    const { WILD_CROWD } = await import("../packages/shared/src/data/wild-crowd.ts");
    if (FARM_CROWD[mapId]?.packed || WILD_CROWD[mapId]?.packed) {
      console.error(`${mapId} จัดมอนเป็นฝูงแล้ว (G6.95): ใช้ node --import tsx tools/map-packs-plan.mts แทน`);
      process.exitCode = 1;
      return;
    }
  }
  const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : undefined;
  const { FARM_CROWD, farmCrowdInput } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { WILD_CROWD, wildCrowdInput, wildOpen } = await import("../packages/shared/src/data/wild-crowd.ts");
  const { planCrowd, crowdCellTable } = await import("../packages/shared/src/data/field-crowd.ts");
  const maps = await import("../packages/shared/src/data/maps.ts");
  const reports = openReports(mapId);
  const key = (x: number, y: number) => `${x},${y}`;
  const sets = reports.map((r) => new Set(r.spots.map(([x, y]) => key(x, y))));
  const live = reports.find((r) => r.set === "live")!;
  for (const r of reports) {
    const moved = r.old.filter((o, i) => o.x !== live.old[i]!.x || o.y !== live.old[i]!.y).map((o) => o.id);
    const unreached = r.links.filter((l) => !l.reached).map((l) => l.id);
    console.error(`[${r.set}] ของประกอบ ${r.props} · ที่วางได้ ${r.spots.length} · ประตู ${r.links.map((l) => `${l.id}→${l.to ?? "ปิด"}`).join(" ")}` +
      `${unreached.length ? ` · เดินไม่ถึง ${unreached.join(" ")}` : ""}${moved.length ? ` · จุดเดิมย้าย ${moved.join(" ")}` : ""}`);
  }
  const open = (p: { x: number; y: number }) => sets.every((s) => s.has(key(p.x, p.y)));
  const wild = WILD_CROWD[mapId];
  const farm = FARM_CROWD[mapId] ?? wild!;
  const size = { "hollowwood-01": maps.HOLLOWWOOD_01, "forest-stairs-01": maps.FOREST_STAIRS, "watchtower-01": maps.WATCHTOWER, "caravan-camp-01": maps.CARAVAN_CAMP, "windmill-bluff-01": maps.WINDMILL_BLUFF, "amber-root-01": maps.AMBER_ROOT, "crystal-cavern-01": maps.CRYSTAL_CAVERN, "pollen-bells-01": maps.POLLEN, "wind-rise-01": maps.WIND_RISE, "bell-pines-01": maps.BELL_PINES, "moon-mirror-01": maps.MOON_MIRROR, "plum-ridge-01": maps.PLUM_RIDGE, "sun-ruins-01": maps.SUN_RUINS, "wildwood-01": maps.WILDWOOD, "thunder-plateau-01": maps.THUNDER_PLATEAU, "embercliff-flats-01": maps.EMBERCLIFF_FLATS, "ironwhorl-quarry-01": maps.IRONWHORL_QUARRY, "spirit-wreck-01": maps.SPIRIT_WRECK, "frostglass-basin-01": maps.FROSTGLASS_BASIN, "shadowveil-pavilion-01": maps.SHADOWVEIL_PAVILION }[mapId]!;
  const entrance = size.links!.find((l) => l.id === farm.entrance)!.arrive;
  const counted = wild ? wildOpen(wild, open) : open;
  const common = live.spots.filter(([x, y]) => counted({ x, y })).length;
  if (wild) console.error(`ที่วางได้ร่วมทุกชุด ${common} · ${(common / (wild.spotsPerMonster ?? 65)).toFixed(0)} ตัวตามความหนาแน่นนี้ · ราว 100 ตัว = spotsPerMonster ${Math.round(common / 100)}`);
  const input = wild ? wildCrowdInput({ width: size.width, height: size.height }, wild, open) : farmCrowdInput({ width: size.width, height: size.height }, farm.rules, open, live.old, entrance, farm.spotsPerMonster);
  const plan = planCrowd(input);
  const { sites } = plan;
  console.log(`// สร้างด้วย tools/farm-crowd-plan.mts ${mapId} (${new Date().toLocaleDateString("sv-SE")} · จุดเดิมของ Codex ${live.old.length} จุด · ที่วางได้ร่วมทุกชุดสวิตช์)`);
  console.log(`[`);
  for (const s of sites) console.log(`  { id: "${s.id}", key: "${s.key}", level: ${s.level}, x: ${s.x}, y: ${s.y} },`);
  console.log(`]`);
  console.log(`// ต่อช่อง (เดิม+เพิ่ม · ~ = เดินไม่ถึง) รวม ${live.old.length}+${sites.length} = ${live.old.length + sites.length}`);
  for (const l of crowdCellTable(plan)) console.log(`// ${l}`);
  const byKey = new Map<string, number>();
  for (const s of sites) byKey.set(`${s.key} Lv${s.level}`, (byKey.get(`${s.key} Lv${s.level}`) ?? 0) + 1);
  console.log(`// เพิ่มตามชนิด: ${[...byKey].sort().map(([k, v]) => `${k}×${v}`).join(", ")}`);
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ mapId, old: live.old, sites, links: reports.map((r) => ({ set: r.set, links: r.links })) }, null, 1));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
