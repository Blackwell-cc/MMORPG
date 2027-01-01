// (G6.95 แชมป์ ทีม G 25 ธ.ค. 2026) จัดมอนเป็นฝูงในแมพฟาร์ม (ต่อจากทุ่งใบอ่อน G6.92) แล้วเขียน packages/shared/src/data/farm-packs-data.ts
// (รอบ 3) แมพว่าง (wild-crowd.ts) เขียน packages/shared/src/data/wild-packs-data.ts
// ไม่สุ่ม ผลเดิมทุกครั้ง · ต้องรันใหม่เมื่อแผนที่ ถนน (tools/roads/*.json → field-roads.ts) จุดของ Codex หรือจุดเดิมของแมพว่างเปลี่ยน
//
//   node --import tsx tools/map-packs-plan.mts            คำนวณทุกแมพที่มีถนนใน FIELD_ROADS และอยู่ใน FARM_CROWD หรือ WILD_CROWD แล้วเขียนไฟล์
//   node --import tsx tools/map-packs-plan.mts --check    คำนวณแล้วเทียบกับไฟล์ ไม่เขียน (ต่างกัน = exit 1)
//
// ที่วางได้ = ร่วมทุกชุดสวิตช์แผนที่ (openReports ตาราง 20 px แบบ tools/farm-crowd-plan.mts) และนอกกรอบห้ามฝูง (FIELD_NO_PACK รอบ 4)
// จุดเดิม: แมพฟาร์ม = จุดของ Codex ตำแหน่งที่ห้องวาง (planYoungleaf) · แมพว่าง = จุดที่วางไว้ตอน G6.79 (WILD_CROWD[แมพ].seeds)
// (G6.100) ตัวเดี่ยวและคู่ระหว่างฝูง (planLoose) ของทุ่งใบอ่อนและทุกแมพที่จัดฝูง เขียน packages/shared/src/data/field-loose-data.ts
//   ทุ่งใบอ่อนใช้ฝูงใน meadow-packs.ts (tools/meadow-crowd-plan.mts) · แมพอื่นใช้ฝูงที่คำนวณในรอบเดียวกัน
import { execFile, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { openReports, type OpenReport } from "./farm-crowd-plan.mts";
import type { Pack } from "../packages/shared/src/data/field-packs.ts";
import type { FarmOldSite } from "../packages/shared/src/data/farm-crowd.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = { farm: `${ROOT}/packages/shared/src/data/farm-packs-data.ts`, wild: `${ROOT}/packages/shared/src/data/wild-packs-data.ts`, loose: `${ROOT}/packages/shared/src/data/field-loose-data.ts` } as const;

/** แมพที่จัดฝูงได้: มีถนนแล้ว และเป็นแมพฟาร์ม (มีจุดของ Codex) หรือแมพว่าง */
export async function packedMapIds(kind?: "farm" | "wild"): Promise<string[]> {
  const { FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
  const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { WILD_CROWD } = await import("../packages/shared/src/data/wild-crowd.ts");
  return Object.keys(FIELD_ROADS).filter((id) => (kind !== "wild" && FARM_CROWD[id]) || (kind !== "farm" && WILD_CROWD[id])).sort();
}

/** ฝูงของแมพนี้ (คำนวณใหม่จากแผนที่ ถนน และจุดเดิม) · reports = openReports(mapId, 20) ที่คำนวณไว้แล้ว (การทดสอบใช้ซ้ำ) */
export async function planMapPacks(mapId: string, reports: OpenReport[] = openReports(mapId, 20)) {
  const { planLoose, planPacks } = await import("../packages/shared/src/data/field-packs.ts");
  const { farmLooseInput, farmPackInput, fieldLooseRules, fieldPackRules, outsideNoPack, stepAside, wildPackInput } = await import("../packages/shared/src/data/farm-packs.ts");
  const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { WILD_CROWD } = await import("../packages/shared/src/data/wild-crowd.ts");
  const { FIELD_NO_PACK, FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
  const { SURVEY_POINTS } = await import("../packages/shared/src/data/survey.ts");
  const { SURVEY_QUIET } = await import("../packages/shared/src/data/survey-places.ts");
  const maps = await import("../packages/shared/src/data/maps.ts");
  // ผังของแมพตามรหัส (MAP_LAYOUTS มีเฉพาะแมพที่สวิตช์เปิด)
  const layout = ({
    "hollowwood-01": maps.HOLLOWWOOD_01, "forest-stairs-01": maps.FOREST_STAIRS, "watchtower-01": maps.WATCHTOWER,
    "caravan-camp-01": maps.CARAVAN_CAMP, "windmill-bluff-01": maps.WINDMILL_BLUFF, "amber-root-01": maps.AMBER_ROOT,
    "crystal-cavern-01": maps.CRYSTAL_CAVERN, "thunder-plateau-01": maps.THUNDER_PLATEAU, "embercliff-flats-01": maps.EMBERCLIFF_FLATS,
    "ironwhorl-quarry-01": maps.IRONWHORL_QUARRY, "spirit-wreck-01": maps.SPIRIT_WRECK, "frostglass-basin-01": maps.FROSTGLASS_BASIN,
    "shadowveil-pavilion-01": maps.SHADOWVEIL_PAVILION,
    // (G6.111 รวม G6.101) 7 แมพที่เปิด 27 ธ.ค.
    "pollen-bells-01": maps.POLLEN, "wind-rise-01": maps.WIND_RISE, "bell-pines-01": maps.BELL_PINES, "moon-mirror-01": maps.MOON_MIRROR,
    "plum-ridge-01": maps.PLUM_RIDGE, "sun-ruins-01": maps.SUN_RUINS, "wildwood-01": maps.WILDWOOD,
  } as Record<string, import("../packages/shared/src/data/maps.ts").MapLayout | undefined>)[mapId];
  if (!layout) throw new Error(`ไม่รู้จักผังของ ${mapId}`);
  const sets = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
  // (รอบ 4) นอกกรอบห้ามฝูง (สิ่งของใหญ่ที่ collision ยังเดินผ่านได้) ขยายด้วยระยะเดินเล่น
  const clear = outsideNoPack(FIELD_NO_PACK[mapId]);
  const open = (p: { x: number; y: number }) => clear(p) && sets.every((s) => s.has(`${p.x},${p.y}`));
  const world = { width: layout.width, height: layout.height };
  const wild = WILD_CROWD[mapId];
  // (G6.100) ตัวเดี่ยว: ที่วางได้ร่วมทุกชุดสวิตช์ · กรอบห้ามฝูงขยายด้วยระยะเดินเล่นของตัวเดี่ยว (farmLooseInput)
  const anySet = (p: { x: number; y: number }) => sets.every((s) => s.has(`${p.x},${p.y}`));
  // (G10.95) แล้วขยับตัวที่อยู่รอบจุดสำรวจของเควสออกไป ผู้เล่นยืนสำรวจได้โดยไม่โดนรุม
  const surveys = SURVEY_POINTS.filter((s) => s.mapId === mapId);
  const loose = async (packs: Pack[], habitats: readonly FarmOldSite[], low: { x: number; y: number }, edge: { top: number; bottom: number; side: number }) => {
    const input = farmLooseInput(world, edge, anySet, packs, habitats, low, FIELD_ROADS[mapId]!, FIELD_NO_PACK[mapId], fieldLooseRules(mapId));
    return stepAside(input, await questFloor(mapId, packs, planLoose(input)), surveys, SURVEY_QUIET);
  };
  if (wild) {
    // (G6.111) ฝูงใหม่ทั้งหมดจากถิ่น: จุดเดิม G6.79 ไม่ต้องอยู่ในฝูงแล้ว
    const packs = planPacks(wildPackInput(world, wild.rules.edge, open, wild.habitats, wild.low, FIELD_ROADS[mapId]!, fieldPackRules(mapId)));
    return { packs, old: [], loose: await loose(packs, wild.habitats, wild.low, wild.rules.edge) };
  }
  const farm = FARM_CROWD[mapId]!;
  const live = reports.find((r) => r.set === "live")!;
  const entrance = layout.links!.find((l) => l.id === farm.entrance)!.arrive;
  const packs = planPacks(farmPackInput(world, farm.rules.edge, open, live.old, entrance, FIELD_ROADS[mapId]!, fieldPackRules(mapId)));
  return { packs, old: live.old, loose: await loose(packs, live.old, entrance, farm.rules.edge) };
}

/** (G6.167) มอนที่เควสให้ล่าต้องมีในแมพอย่างน้อยเท่านี้ (เกิดใหม่ 20 วินาที = ล่าต่อเนื่องได้) */
export const QUEST_MONSTER_FLOOR = 10;
/**
 * เควสบางตอนให้ล่ามอนที่ทั้งแมพมีตัวเดียว (หอคอย ตอน 20: คางคกบ่อหิน Lv 23 ต้องล่า 26 ตัว): เปลี่ยนตัวเดี่ยวที่ใกล้จุดล่าของเควส
 * เป็นชนิดและเลเวลที่เควสต้องการจนครบ · ไม่แตะฝูง ไม่ย้ายจุด ไม่ทำให้เควสอื่นหรือชนิดอื่นในแมพขาด
 */
export async function questFloor(mapId: string, packs: Pack[], loose: Pack[]): Promise<Pack[]> {
  const { MAIN_QUEST_DATA, MAIN_QUEST_REGIONAL_TARGETS } = await import("../packages/shared/src/data/main-quests.ts");
  const members = () => [...packs, ...loose].flatMap((p) => p.members);
  const keys = new Set(members().map((m) => m.key));
  type Want = { at: { x: number; y: number }; kinds: { key: string; level: number }[] };
  const wants: Want[] = [];
  for (const q of MAIN_QUEST_DATA) {
    const o = q.objectives.find((x) => x.kind === "kill");
    const t = o?.target as { mapId: string; typeId: string; typeIds?: readonly string[]; minLevel: number; maxLevel: number } | undefined;
    const at = MAIN_QUEST_REGIONAL_TARGETS[q.id];
    if (!t || !at || t.mapId !== mapId) continue;
    const kinds = (t.typeIds ?? [t.typeId]).map((id) => /^hollow\.(.+)\.(\d+)$/.exec(id)).filter((m) => !!m).map((m) => ({ key: m[1]!, level: Number(m[2]) }))
      .filter((k) => k.level >= t.minLevel && k.level <= t.maxLevel);
    if (kinds.length && kinds.every((k) => keys.has(k.key))) wants.push({ at, kinds });
  }
  const fits = (w: Want, m: { key: string; level: number }) => w.kinds.some((k) => k.key === m.key && k.level === m.level);
  const count = (w: Want) => members().filter((m) => fits(w, m)).length;
  // ผู้ให้: ใกล้จุดล่าก่อน · ตัวที่เควสอื่นใช้อยู่นับว่าไกลขึ้นหนึ่งจอ จึงหยิบตัวที่ไม่มีเควสไหนใช้ก่อน
  const give = (g: Pack, at: { x: number; y: number }) => Math.hypot(g.x - at.x, g.y - at.y) + (wants.some((o) => fits(o, g)) ? 900 : 0);
  for (const w of [...wants].sort((a, b) => count(a) - count(b))) {
    const near = [...loose].sort((a, b) => give(a, w.at) - give(b, w.at));
    for (const group of near) {
      const have = count(w);
      if (have >= QUEST_MONSTER_FLOOR) break;
      if (fits(w, group)) continue;
      const n = group.members.length;
      if (wants.some((o) => o !== w && fits(o, group) && count(o) - n < QUEST_MONSTER_FLOOR)) continue;
      // เลเวลที่ยังมีน้อยที่สุดในแมพก่อน เควสที่รับหลายเลเวลจึงเจอครบทุกเลเวล
      const has = (k: { key: string; level: number }) => members().filter((m) => m.key === k.key && m.level === k.level).length;
      const kind = w.kinds.reduce((a, b) => (has(b) < has(a) ? b : a));
      if (kind.key !== group.key && members().filter((m) => m.key === group.key).length - n < QUEST_MONSTER_FLOOR) continue;
      Object.assign(group, kind);
      for (const m of group.members) Object.assign(m, kind);
    }
  }
  return loose;
}

/**
 * (G6.100) ตัวเดี่ยวของทุ่งใบอ่อน: ฝูงใน meadow-packs.ts · ที่วางได้และชนิดจาก meadowLooseInput
 * (G6.111) คำนวณใน process ลูกที่เปิดหุบสนแบบออนไลน์ (PINES_OPEN อ่านค่าครั้งเดียวตอนโหลด): ด่านเหนือเป็นประตูสองเสา จุดลงอยู่ที่ y 904
 */
export function planMeadowLooseOnline(): Pack[] {
  const r = spawnSync(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), "--meadow-loose"], {
    cwd: ROOT, env: { ...process.env, UPCLASS_BELL_PINES: "1" }, encoding: "utf8", maxBuffer: 16 << 20,
  });
  if (r.status !== 0) throw new Error(r.stderr);
  return JSON.parse(r.stdout.slice(r.stdout.lastIndexOf("\n[") + 1)) as Pack[];
}

export async function planMeadowLooseNow(): Promise<Pack[]> {
  const { meadowLooseInput } = await import("../packages/shared/src/data/meadow-crowd.ts");
  const { planLoose } = await import("../packages/shared/src/data/field-packs.ts");
  // ตัวโหลด .env ของ Colyseus พิมพ์ข้อความตอน import (console.info): ปิดชั่วคราว
  const info = console.info;
  console.info = () => {};
  const { currentFieldRoomConfig } = await import("../packages/server/src/rooms/config.ts");
  console.info = info;
  return planLoose(meadowLooseInput(currentFieldRoomConfig().collision));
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
    `// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.95) · ห้ามแก้มือ รันใหม่เมื่อแผนที่ ถนน ถิ่น หรือจำนวนรวม (FIELD_TOTAL) ของแมพว่างเปลี่ยน`,
    `// ฝูงมอนของแมพว่าง: แต่ละฝูง 3–5 ตัว รหัส x1, x2, ... · (G6.111) วางใหม่ทั้งหมดจากถิ่นของแมพ ฝูงไม่เกินราว 45% ของมอนในแมพ`,
    `// ห้องอ่านผ่าน wild-crowd.ts (sites = ทุกตัวของฝูง · seeds = จุดเดิม G6.79 ไม่ใช้แล้ว) · กติกาและตัววางอยู่ farm-packs.ts`,
    `import type { Pack } from "./field-packs.ts";`,
    ``,
    `export const WILD_PACKS: Readonly<Record<string, readonly Pack[]>> = {`,
  ],
} as const;

/** (G6.100) หัวไฟล์ตัวเดี่ยว · สรุปแต่ละแมพ: จำนวนตัวเดี่ยว คู่ รวมกับฝูง */
const LOOSE_HEAD = [
  `// สร้างด้วย node --import tsx tools/map-packs-plan.mts (G6.100) · ห้ามแก้มือ รันใหม่เมื่อฝูง แผนที่ ถนน หรือกติกาตัวเดี่ยวเปลี่ยน`,
  `// ตัวเดี่ยวและคู่ระหว่างฝูง: กลุ่ม s1, s2, ... สมาชิก 1–2 ตัว รหัส l1, l2, ... · ไม่ช่วยใคร เดินเล่นกว้างกว่าฝูง`,
  `// ห้องอ่านผ่าน meadow-crowd.ts farm-crowd.ts wild-crowd.ts · กติกาอยู่ meadow-crowd.ts (ทุ่งใบอ่อน) farm-packs.ts (แมพอื่น) ตัววาง field-packs.ts`,
  `import type { Pack } from "./field-packs.ts";`,
  ``,
  `export const FIELD_LOOSE: Readonly<Record<string, readonly Pack[]>> = {`,
];

function looseLines(id: string, loose: readonly Pack[], packCount: number): string[] {
  const n = loose.reduce((t, g) => t + g.members.length, 0);
  const pairs = loose.filter((g) => g.members.length === 2).length;
  console.error(`${id}: ตัวเดี่ยว ${n} ตัว (${loose.length - pairs} เดี่ยว · ${pairs} คู่) · รวมกับฝูง ${packCount + n}`);
  return [`  // ${id}: ${n} ตัว (เดี่ยว ${loose.length - pairs} · คู่ ${pairs}) · รวมกับฝูง ${packCount} = ${packCount + n}`, `  "${id}": [`, ...loose.map(packText), `  ],`];
}

/** คำนวณแมพละ process พร้อมกันไม่เกิน PLAN_AT_ONCE (เดิมทีละแมพ 6–8 นาที) · ผลเท่าเดิมทุกครั้ง */
const PLAN_AT_ONCE = 5;
async function planAll(ids: readonly string[]): Promise<Map<string, Awaited<ReturnType<typeof planMapPacks>>>> {
  const out = new Map<string, Awaited<ReturnType<typeof planMapPacks>>>();
  const left = [...ids];
  const run = promisify(execFile);
  await Promise.all(Array.from({ length: PLAN_AT_ONCE }, async () => {
    for (let id = left.shift(); id; id = left.shift()) {
      const r = await run(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), "--map", id], { cwd: ROOT, maxBuffer: 64 << 20 });
      out.set(id, JSON.parse(r.stdout.slice(r.stdout.lastIndexOf("\n{") + 1)) as Awaited<ReturnType<typeof planMapPacks>>);
    }
  }));
  return out;
}

async function main(): Promise<void> {
  const one = process.argv.indexOf("--map");
  if (one > 0) {
    process.stdout.write(`\n${JSON.stringify(await planMapPacks(process.argv[one + 1]!))}\n`);
    return;
  }
  if (process.argv.includes("--meadow-loose")) {
    process.stdout.write(`\n${JSON.stringify(await planMeadowLooseNow())}\n`);
    return;
  }
  const check = process.argv.includes("--check");
  let bad = false;
  const looseOut: string[] = [...LOOSE_HEAD];
  {
    const { MEADOW_PACKS } = await import("../packages/shared/src/data/meadow-packs.ts");
    looseOut.push(...looseLines("meadow-01", planMeadowLooseOnline(), MEADOW_PACKS.reduce((t, p) => t + p.members.length, 0)));
  }
  const looseByMap = new Map<string, string[]>();
  const planned = await planAll(await packedMapIds());
  for (const kind of ["farm", "wild"] as const) {
    const lines: string[] = [...HEAD[kind]];
    for (const id of await packedMapIds(kind)) {
      const { packs, old, loose } = planned.get(id)!;
      looseByMap.set(id, looseLines(id, loose, packs.reduce((t, p) => t + p.members.length, 0)));
      const n = packs.reduce((t, p) => t + p.members.length, 0);
      const sizes = new Map<number, number>();
      for (const p of packs) sizes.set(p.members.length, (sizes.get(p.members.length) ?? 0) + 1);
      const sizeText = [...sizes].sort((a, b) => a[0] - b[0]).map(([s, c]) => `${s} ตัว × ${c}`).join(" · ");
      lines.push(`  // ${id}: ${n} ตัว${kind === "farm" ? ` (จุดเดิมของ Codex ${old.length} + ตัวใหม่ ${n - old.length})` : ""} ใน ${packs.length} ฝูง · ${sizeText}`);
      lines.push(`  "${id}": [`, ...packs.map(packText), `  ],`);
      console.error(`${id}: ${n} ตัว ${packs.length} ฝูง (${sizeText})`);
    }
    lines.push(`};`, ``);
    bad = put(OUT[kind], lines.join("\n"), check) || bad;
  }
  for (const lines of looseByMap.values()) looseOut.push(...lines);
  looseOut.push(`};`, ``);
  bad = put(OUT.loose, looseOut.join("\n"), check) || bad;
  if (bad) process.exit(1);
}

/** เขียนไฟล์ · check = เทียบอย่างเดียว คืน true เมื่อไม่ตรง */
function put(path: string, text: string, check: boolean): boolean {
  const file = path.split("/").pop();
  if (!check) {
    writeFileSync(path, text);
    return false;
  }
  let now = "";
  try {
    now = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  } catch {
    // ยังไม่มีไฟล์ = ไม่ตรง
  }
  if (now !== text) {
    console.error(`${file} ไม่ตรงผลคำนวณ: รัน node --import tsx tools/map-packs-plan.mts`);
    return true;
  }
  console.error(`${file} ตรงผลคำนวณ`);
  return false;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
