// (G6.100 แชมป์ ทีม G 25 ธ.ค. 2026) วัดว่ามอนกระจายทั่วแมพแค่ไหน: สุ่มจุดที่เดินถึงได้ (นอกเขตพักรอบประตูและจุดเกิด)
// เปิดกรอบจอรอบจุดนั้นแล้วนับมอนที่บ้านอยู่ในกรอบ · ไม่สุ่มต่างกันระหว่างรอบ (ตัวสุ่มตั้งเลขตามแมพ) ก่อน-หลังเทียบกันได้
//
//   node --import tsx tools/monster-spread-measure.mts [--maps meadow-01,hollowwood-01] [--n 3000] [--json ไฟล์] [--packs-only]
//   --packs-only = นับเฉพาะฝูง (ไม่มีตัวเดี่ยว G6.100) = ก่อน G6.100 เพราะฝูงเท่าเดิมทุกตัว
//   (G6.111) --dump ไฟล์ = เก็บบ้านมอนของทุกแมพ · --homes ไฟล์ = วัดบ้านที่เก็บไว้แทนของปัจจุบัน (เทียบก่อนและหลังด้วยจุดวัดชุดเดียวกัน)
//
// (G6.111) เต็มพื้นที่: แบ่งแมพเป็นช่อง 683×384 (หนึ่งในสี่จอ) นับเฉพาะช่องที่วางมอนได้ (จุดตาราง 20 px ที่ตัววางตัวเดี่ยวใช้ได้อย่างน้อย CELL.spots จุด)
//   ช่องที่มีบ้านมอนอย่างน้อย 1 ตัว = มีมอน · shifted = ผลต่ำสุดเมื่อเลื่อนตารางครึ่งช่อง (กันตัววางเข้าทางตารางเดียว)
//   place = ระยะจากจุดที่วางได้ทุกจุดถึงมอนที่ใกล้สุด · ฝูง = มอนที่ไม่ใช่ตัวเดี่ยว จุดเกิดห่างกันไม่เกิน PACK_RETURN.link ต่อกัน (แบบที่ห้องให้เกิดใหม่พร้อมกัน)
//
// กรอบ: world = 1366×768 หน่วยโลก (เข้มกว่า) · screen = จอ 1366×768 ที่ซูม 100% (สเกลกล้อง 0.805 เห็นโลก 1697×954)
// จอว่าง = กรอบที่ไม่มีมอนเลย · "วางไม่ได้" = จอว่างที่ในกรอบไม่มีจุดที่ตัววางตัวเดี่ยวใช้ได้เลย (ไม่นับเป็นความผิดของตัววาง)
// ถนน: จุดบนเส้นกลางถนนทุก 40 px ที่มีมอนตีก่อน (ฝูงของแมพที่มีกติกา G6.93) อยู่ในระยะเข้าตีก่อน + ระยะเดินเล่นของมอนตัวนั้น
// ใช้ชุดสวิตช์แมพของลิงก์ออนไลน์ (SWITCH_SETS.live ของ tools/farm-crowd-plan.mts) · ตำแหน่งมอน = บ้านตามแผนของห้อง
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FILL_CELL } from "../packages/shared/src/data/field-packs.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
/** แมพล่าที่เปิดออนไลน์ (27 ธ.ค. เปิดครบ) · 3 แมพสุดท้ายยังไม่มีมอน (ไม่มีจุดในห้องและไม่อยู่ใน WILD_CROWD) */
export const ONLINE_MAPS = [
  "meadow-01", "hollowwood-01", "forest-stairs-01", "watchtower-01", "caravan-camp-01", "windmill-bluff-01", "amber-root-01",
  "crystal-cavern-01", "thunder-plateau-01", "embercliff-flats-01", "ironwhorl-quarry-01", "spirit-wreck-01", "frostglass-basin-01", "shadowveil-pavilion-01",
  "pollen-bells-01", "wind-rise-01", "bell-pines-01", "moon-mirror-01", "plum-ridge-01", "sun-ruins-01", "wildwood-01",
  "jadecrag-valley-01", "whitecrown-glacier-01", "winterstorm-pass-01",
] as const;
/** (G6.111) ช่องหนึ่งในสี่จอ · ช่องที่มีจุดวางได้ (ตาราง 20 px) น้อยกว่า spots ไม่นับว่าวางได้ (เต็มช่อง = ราว 650 จุด) */
export const CELL = { ...FILL_CELL, spots: 20 } as const;
export const VIEW = { world: { w: 1366, h: 768 }, screen: { w: Math.round(1366 / 0.805), h: Math.round(768 / 0.805) } } as const;

/** (G6.111) ช่องหนึ่งในสี่จอที่วางมอนได้ (open) มีมอนกี่ช่อง (filled) · ox oy = เลื่อนตาราง · farm-packs.test.ts ใช้ตัวเดียวกัน */
export function cellFill(homes: readonly { x: number; y: number }[], placeable: readonly { x: number; y: number }[], ox = 0, oy = 0): { open: number; filled: number; share: number } {
  const at = (p: { x: number; y: number }) => `${Math.floor((p.x + ox) / CELL.w)},${Math.floor((p.y + oy) / CELL.h)}`;
  const spots = new Map<string, number>();
  for (const s of placeable) spots.set(at(s), (spots.get(at(s)) ?? 0) + 1);
  const open = [...spots].filter(([, c]) => c >= CELL.spots).map(([k]) => k);
  const has = new Set(homes.map(at));
  const filled = open.filter((k) => has.has(k)).length;
  return { open: open.length, filled, share: open.length ? filled / open.length : 1 };
}

export interface Home {
  x: number;
  y: number;
  /** ตีก่อนได้ (แมพที่มีกติกาฝูงและไม่ใช่ตัวเดี่ยว) */
  aggro: number;
  wander: number;
  loose: boolean;
}

export interface SpreadRow {
  map: string;
  monsters: number;
  loose: number;
  samples: number;
  world: { empty: number; emptyUnplaceable: number; p10: number; median: number; mean: number };
  screen: { empty: number; emptyUnplaceable: number; p10: number; median: number; mean: number };
  nearest: { p50: number; p95: number; max: number };
  road: { points: number; inReach: number };
  /** (G6.111) มีเมื่อส่ง placeable มา */
  cells?: { open: number; filled: number; share: number; shifted: number };
  place?: { p95: number; max: number };
  packs: { monsters: number; share: number; sizes: Record<number, number> };
}

async function layoutOf(mapId: string) {
  const maps = await import("../packages/shared/src/data/maps.ts");
  const table: Record<string, import("../packages/shared/src/data/maps.ts").MapLayout> = {
    "meadow-01": maps.MEADOW_01, "hollowwood-01": maps.HOLLOWWOOD_01, "forest-stairs-01": maps.FOREST_STAIRS, "watchtower-01": maps.WATCHTOWER,
    "caravan-camp-01": maps.CARAVAN_CAMP, "windmill-bluff-01": maps.WINDMILL_BLUFF, "amber-root-01": maps.AMBER_ROOT,
    "crystal-cavern-01": maps.CRYSTAL_CAVERN, "thunder-plateau-01": maps.THUNDER_PLATEAU, "embercliff-flats-01": maps.EMBERCLIFF_FLATS,
    "ironwhorl-quarry-01": maps.IRONWHORL_QUARRY, "spirit-wreck-01": maps.SPIRIT_WRECK, "frostglass-basin-01": maps.FROSTGLASS_BASIN,
    "shadowveil-pavilion-01": maps.SHADOWVEIL_PAVILION, "pollen-bells-01": maps.POLLEN, "wind-rise-01": maps.WIND_RISE, "bell-pines-01": maps.BELL_PINES,
    "moon-mirror-01": maps.MOON_MIRROR, "plum-ridge-01": maps.PLUM_RIDGE, "sun-ruins-01": maps.SUN_RUINS, "wildwood-01": maps.WILDWOOD,
    "jadecrag-valley-01": maps.JADECRAG_VALLEY, "whitecrown-glacier-01": maps.WHITE_CROWN_GLACIER, "winterstorm-pass-01": maps.WINTERSTORM_PASS,
  };
  const layout = table[mapId];
  if (!layout) throw new Error(`ไม่รู้จักแมพ ${mapId}`);
  return layout;
}

/** บ้านของมอนทุกตัวของแมพตามแผนของห้อง (FieldRoom: ทุ่งใบอ่อน meadowCrowdPlans · แมพฟาร์ม จุดของ Codex ที่ย้ายแล้ว + farmCrowdPlans · แมพว่าง wildCrowdPlans) */
export async function homesOf(mapId: string): Promise<Home[]> {
  const { meadowCrowdPlans } = await import("../packages/shared/src/data/meadow-crowd.ts");
  const { FARM_CROWD, farmCrowdPlans } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { FARM_PACKS } = await import("../packages/shared/src/data/farm-packs-data.ts");
  const { wildCrowdPlans } = await import("../packages/shared/src/data/wild-crowd.ts");
  const { packRuleFor } = await import("../packages/shared/src/data/monster-pack.ts");
  const rule = packRuleFor(mapId);
  type Plan = { def: { wanderRadius: number; loose?: boolean }; home: { x: number; y: number } };
  const of = (p: Plan): Home => ({ x: p.home.x, y: p.home.y, wander: p.def.wanderRadius, loose: p.def.loose === true, aggro: rule && !p.def.loose ? rule.aggroRadius : 0 });
  if (mapId === "meadow-01") return (meadowCrowdPlans() as Plan[]).map(of);
  const farm = FARM_CROWD[mapId];
  if (farm) {
    // จุดของ Codex ย้ายเข้าฝูงแล้ว (moved) · ระยะเดินเล่นของฝูง = FARM_PACK_WANDER (farmPackDef) แบบตัวใหม่ของฝูง
    const { FARM_PACK_WANDER } = await import("../packages/shared/src/data/farm-crowd.ts");
    const codex = (FARM_PACKS[mapId] ?? []).flatMap((p) => p.members).filter((m) => !/^[xl]\d+$/.test(m.id));
    return [...codex.map((m) => of({ def: { wanderRadius: FARM_PACK_WANDER }, home: m })), ...(farmCrowdPlans(mapId) as Plan[]).map(of)];
  }
  return (wildCrowdPlans(mapId) as Plan[]).map(of);
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seedOf = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/**
 * วัดแมพเดียว (ต้องรันใน process ที่ตั้งสวิตช์แมพแบบออนไลน์แล้ว) · placeable = จุดที่ตัววางตัวเดี่ยวใช้ได้ (looseSpots · ไม่ส่ง = ไม่แยกจอว่างที่วางไม่ได้)
 */
export async function measureMap(mapId: string, n = 3000, homes?: Home[], placeable?: readonly { x: number; y: number }[]): Promise<SpreadRow> {
  const layout = await layoutOf(mapId);
  const { compileCollision } = await import("../packages/shared/src/rules/collision.ts");
  const { reachFrom } = await import("../packages/shared/src/data/field-crowd.ts");
  const { havensOf } = await import("../packages/server/src/rooms/monster-pack.ts");
  const { FARM_CROWD } = await import("../packages/shared/src/data/farm-crowd.ts");
  const { NATIVE_CROWD, WILD_CROWD } = await import("../packages/shared/src/data/wild-crowd.ts");
  const { FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
  const { MEADOW_ROADS } = await import("../packages/shared/src/data/meadow-roads.ts");
  const world = compileCollision(layout);
  const entranceId = mapId === "meadow-01" ? "town-gate" : (FARM_CROWD[mapId] ?? WILD_CROWD[mapId] ?? NATIVE_CROWD[mapId])!.entrance;
  const entrance = layout.links!.find((l) => l.id === entranceId)!;
  const reach = reachFrom(world, entrance.arrive, 20, 22);
  const havens = havensOf(layout);
  const all = homes ?? (await homesOf(mapId));
  const { packsOf } = await import("../packages/server/src/rooms/pack-return.ts");
  const roads = mapId === "meadow-01" ? MEADOW_ROADS : FIELD_ROADS[mapId] ?? [];
  // ช่องค้น 256 px
  const cell = 256;
  const grid = new Map<string, Home[]>();
  for (const h of all) {
    const k = `${Math.floor(h.x / cell)},${Math.floor(h.y / cell)}`;
    (grid.get(k) ?? grid.set(k, []).get(k)!).push(h);
  }
  const inBox = (cx: number, cy: number, w: number, h: number) => {
    let c = 0;
    for (let gy = Math.floor((cy - h / 2) / cell); gy <= Math.floor((cy + h / 2) / cell); gy++) {
      for (let gx = Math.floor((cx - w / 2) / cell); gx <= Math.floor((cx + w / 2) / cell); gx++) {
        for (const m of grid.get(`${gx},${gy}`) ?? []) if (Math.abs(m.x - cx) <= w / 2 && Math.abs(m.y - cy) <= h / 2) c++;
      }
    }
    return c;
  };
  const nearest = (x: number, y: number) => all.reduce((d, m) => Math.min(d, Math.hypot(m.x - x, m.y - y)), Infinity);
  const spotGrid = new Map<string, { x: number; y: number }[]>();
  for (const s of placeable ?? []) {
    const k = `${Math.floor(s.x / cell)},${Math.floor(s.y / cell)}`;
    (spotGrid.get(k) ?? spotGrid.set(k, []).get(k)!).push(s);
  }
  const boxPlaceable = (cx: number, cy: number, w: number, h: number) => {
    if (!placeable) return true;
    for (let gy = Math.floor((cy - h / 2) / cell); gy <= Math.floor((cy + h / 2) / cell); gy++) {
      for (let gx = Math.floor((cx - w / 2) / cell); gx <= Math.floor((cx + w / 2) / cell); gx++) {
        for (const s of spotGrid.get(`${gx},${gy}`) ?? []) if (Math.abs(s.x - cx) <= w / 2 && Math.abs(s.y - cy) <= h / 2) return true;
      }
    }
    return false;
  };
  const next = rng(seedOf(mapId));
  const pts: { x: number; y: number }[] = [];
  for (let tries = 0; pts.length < n && tries < n * 200; tries++) {
    const x = Math.round(next() * world.width);
    const y = Math.round(next() * world.height);
    if (!reach(x, y) || havens.some((h) => Math.hypot(h.x - x, h.y - y) <= h.r)) continue;
    pts.push({ x, y });
  }
  const sum = (view: { w: number; h: number }) => {
    const counts = pts.map((p) => inBox(p.x, p.y, view.w, view.h));
    const sorted = [...counts].sort((a, b) => a - b);
    const emptyAt = pts.filter((_, i) => counts[i] === 0);
    const unplaceable = emptyAt.filter((p) => !boxPlaceable(p.x, p.y, view.w, view.h)).length;
    return {
      empty: emptyAt.length / pts.length,
      emptyUnplaceable: unplaceable / pts.length,
      p10: sorted[Math.floor(0.1 * (sorted.length - 1))]!,
      median: sorted[Math.floor(0.5 * (sorted.length - 1))]!,
      mean: counts.reduce((a, b) => a + b, 0) / counts.length,
    };
  };
  const near = pts.map((p) => nearest(p.x, p.y)).sort((a, b) => a - b);
  // (G6.111) ช่องหนึ่งในสี่จอ
  const cellsAt = (ox: number, oy: number) => cellFill(all, placeable ?? [], ox, oy);
  const gap = (placeable ?? []).map((s) => nearest(s.x, s.y)).sort((a, b) => a - b);
  const sizes: Record<number, number> = {};
  const inPacks = all.filter((m) => !m.loose);
  for (const g of packsOf(inPacks.map((m) => ({ site: { x: m.x, y: m.y }, def: { respawnMs: 0 }, alive: true, diedAt: 0 })))) sizes[g.length] = (sizes[g.length] ?? 0) + 1;
  // ถนน: จุดบนเส้นกลางทุก 40 px ที่เดินถึงได้
  let roadPoints = 0;
  let inReach = 0;
  for (const r of roads) {
    for (let i = 1; i < r.line.length; i++) {
      const [ax, ay] = r.line[i - 1]!;
      const [bx, by] = r.line[i]!;
      const len = Math.hypot(bx - ax, by - ay);
      for (let s = 0; s < len; s += 40) {
        const x = ax + ((bx - ax) * s) / len;
        const y = ay + ((by - ay) * s) / len;
        if (!reach(x, y)) continue;
        roadPoints++;
        if (all.some((m) => m.aggro > 0 && Math.hypot(m.x - x, m.y - y) <= m.aggro + m.wander)) inReach++;
      }
    }
  }
  return {
    map: mapId,
    monsters: all.length,
    loose: all.filter((m) => m.loose).length,
    samples: pts.length,
    world: sum(VIEW.world),
    screen: sum(VIEW.screen),
    nearest: { p50: Math.round(near[Math.floor(0.5 * (near.length - 1))]!), p95: Math.round(near[Math.floor(0.95 * (near.length - 1))]!), max: Math.round(near[near.length - 1]!) },
    road: { points: roadPoints, inReach },
    ...(placeable && gap.length ? {
      cells: { ...cellsAt(0, 0), shifted: Math.min(...[[0, 0], [CELL.w / 2, 0], [0, CELL.h / 2], [CELL.w / 2, CELL.h / 2]].map(([x, y]) => cellsAt(x!, y!).share)) },
      place: { p95: Math.round(gap[Math.floor(0.95 * (gap.length - 1))]!), max: Math.round(gap[gap.length - 1]!) },
    } : {}),
    packs: { monsters: inPacks.length, share: all.length ? inPacks.length / all.length : 0, sizes },
  };
}

/**
 * จุดที่ตัววางตัวเดี่ยวใช้ได้ (ไม่นับระยะห่างจากมอนตัวอื่น): ทุ่งใบอ่อน meadowLooseOpen · แมพอื่นที่วางได้ร่วมทุกชุดสวิตช์ (ตาราง 20 px)
 * ห่างขอบถนน FARM_LOOSE_RULES.roadClear และนอกกรอบห้ามฝูงที่ขยายด้วยระยะเดินเล่นของตัวเดี่ยว · จอว่างที่ไม่มีจุดเหล่านี้เลย = วางไม่ได้จริง
 */
export async function looseSpots(mapId: string, given?: readonly { spots: readonly (readonly [number, number])[] }[]): Promise<{ x: number; y: number }[]> {
  const out: { x: number; y: number }[] = [];
  if (mapId === "meadow-01") {
    const { MEADOW_CROWD_RULES, meadowLooseOpen } = await import("../packages/shared/src/data/meadow-crowd.ts");
    const info = console.info;
    console.info = () => {};
    const { currentFieldRoomConfig } = await import("../packages/server/src/rooms/config.ts");
    console.info = info;
    const world = currentFieldRoomConfig().collision;
    const open = meadowLooseOpen(world);
    const e = MEADOW_CROWD_RULES.edge;
    for (let y = e.top; y <= world.height - e.bottom; y += 20) for (let x = e.side; x <= world.width - e.side; x += 20) if (open({ x, y })) out.push({ x, y });
    return out;
  }
  const { openReports } = await import("./farm-crowd-plan.mts");
  const { roadGapOf } = await import("../packages/shared/src/data/field-packs.ts");
  const { FARM_LOOSE_RULES, outsideNoPack } = await import("../packages/shared/src/data/farm-packs.ts");
  const { FIELD_NO_PACK, FIELD_ROADS } = await import("../packages/shared/src/data/field-roads.ts");
  const reports = given ?? openReports(mapId, 20);
  const sets = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
  const gap = roadGapOf(FIELD_ROADS[mapId] ?? []);
  const clear = outsideNoPack(FIELD_NO_PACK[mapId], FARM_LOOSE_RULES.wander);
  for (const [x, y] of reports[0]!.spots) {
    const p = { x, y };
    if (sets.every((s) => s.has(`${x},${y}`)) && gap(p) >= FARM_LOOSE_RULES.roadClear && clear(p)) out.push(p);
  }
  return out;
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
export function rowText(r: SpreadRow): string {
  return `${r.map.padEnd(23)} ${String(r.monsters).padStart(4)} (เดี่ยว ${String(r.loose).padStart(3)}) · กรอบโลก 1366×768 ว่าง ${pct(r.world.empty).padStart(6)} (ในที่วางได้ ${pct(r.world.empty - r.world.emptyUnplaceable)} · วางไม่ได้ ${pct(r.world.emptyUnplaceable)}) กลาง ${r.world.median} p10 ${r.world.p10}` +
    ` · จอจริง ว่าง ${pct(r.screen.empty).padStart(6)} กลาง ${r.screen.median} · ใกล้สุด p50 ${r.nearest.p50} p95 ${r.nearest.p95} max ${r.nearest.max} · ถนนในระยะตีก่อน ${r.road.inReach}/${r.road.points}` +
    (r.cells ? ` · ช่องที่วางได้มีมอน ${r.cells.filled}/${r.cells.open} = ${pct(r.cells.share)} (เลื่อนตาราง ${pct(r.cells.shifted)}) · จากจุดที่วางได้ p95 ${r.place!.p95} max ${r.place!.max}` : "") +
    ` · ฝูง ${pct(r.packs.share)} ${JSON.stringify(r.packs.sizes)}`;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
  if (!process.env.UPCLASS_SPREAD_CHILD) {
    // ชุดสวิตช์แมพของลิงก์ออนไลน์ แล้วรันตัวเองอีกครั้ง
    const { SWITCH_SETS } = await import("./farm-crowd-plan.mts");
    const r = spawnSync(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), ...args], {
      cwd: ROOT, env: { ...process.env, ...SWITCH_SETS.live, UPCLASS_SPREAD_CHILD: "1" }, stdio: "inherit",
    });
    process.exit(r.status ?? 1);
  }
  const maps = (opt("maps") ?? ONLINE_MAPS.join(",")).split(",");
  const n = Number(opt("n") ?? 3000);
  const rows: SpreadRow[] = [];
  const saved = opt("homes") ? (JSON.parse(readFileSync(opt("homes")!, "utf8")) as Record<string, Home[]>) : undefined;
  const dump: Record<string, Home[]> = {};
  for (const id of maps) {
    const homes = (saved?.[id] ?? (await homesOf(id))).filter((h) => !args.includes("--packs-only") || !h.loose);
    dump[id] = homes;
    if (!homes.length) {
      console.log(`${id.padEnd(23)}    0 ไม่มีมอน`);
      continue;
    }
    const row = await measureMap(id, n, homes, await looseSpots(id));
    rows.push(row);
    console.log(rowText(row));
  }
  const dumpTo = opt("dump");
  if (dumpTo) writeFileSync(dumpTo, JSON.stringify(dump));
  const json = opt("json");
  if (json) writeFileSync(json, JSON.stringify(rows, null, 1));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
