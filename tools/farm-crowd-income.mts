// (G6.78 แชมป์ ทีม H 23 ธ.ค. 2026) ประมาณ EXP และเหรียญต่อชั่วโมงในแมพฟาร์ม ก่อน (จุดของ Codex เกิดใหม่ 8 วิ) เทียบหลัง
// (จุดเดิม + จุดเพิ่มของ farm-crowd.ts เกิดใหม่ 4 วิ) ที่ผู้เล่น 1, 10, 30 คน · เป็นการคำนวณ ไม่ใช่การวัดจากผู้เล่นจริง
// ค่ามอน (HP โล่ EXP ตารางของ) ตัวเดียวกับเซิร์ฟเวอร์ · เหรียญ = ราคารับซื้อของร้าน (sellPriceOf) × โอกาสได้ของแต่ละชิ้นตาม rollDrops
// (ได้ของไม่เกิน 1 ชิ้นต่อตัว) สมมติขายทุกชิ้น · ไม่สุ่ม ผลเดิมทุกครั้ง
//
//   node --import tsx tools/farm-crowd-income.mts [hollowwood-01 forest-stairs-01 meadow-01 watchtower-01 …] [--minutes 60]
//   node --import tsx tools/farm-crowd-income.mts hollowwood-01 --loose     (G6.100) ก่อน = ฝูง · หลัง = ฝูง + ตัวเดี่ยวและคู่
//   node --import tsx tools/farm-crowd-income.mts watchtower-01 --fight 20     ผู้เล่น Lv นี้สู้มอนของ Codex แต่ละชนิดทีละตัว
//
// แถวเลเวลเริ่มที่เลเวลต่ำสุดของมอนในแมพ (แมพที่เริ่มเหนือเพดานพอดี เช่นหอคอย Lv 21 เริ่มแถวที่ Lv 20 = ผู้เล่นเลเวลตันที่เข้าแมพนี้)
// แถวที่เกินเพดาน (MAX_LEVEL) มีดาว: ผู้เล่นยังไปไม่ถึง ใช้เทียบแมพข้างเคียงเท่านั้น
//
// แบบผู้เล่น (เหมือน tools/meadow-crowd-income.mts ของ G6.76):
//   ตีปกติแบบ Warrior ไม่ใช้สกิล ไม่ลงแต้ม ไม่มีอุปกรณ์: ดาเมจต่อครั้ง 27 + 1.5 × (Lv − 1) · 3.5 ครั้งต่อวินาที · โล่นับรวมกับ HP
//   ต่อตัวเสียเวลาเพิ่ม 1 วินาที (เข้าระยะ เก็บของ) · เดิน 220 px/วิ ÷ 1.25 (อ้อมต้นไม้ หิน) · ล่ามอน Lv−1 ถึง Lv+1
//   เลือกตัวถัดไปที่ได้ EXP ต่อวินาทีมากสุด (เดิน รอเกิดใหม่ ตี) · หลายคนเริ่มพร้อมกันที่จุดโผล่ประตูเลเวลต่ำ แย่งตัวเดียวกันไม่ได้
//   (คนที่ตัดสินใจก่อนได้ก่อน ตัวนั้นว่างอีกเมื่อเกิดใหม่) · เลเวลคงที่ตลอดชั่วโมง (วัดรายเลเวล) · เพดานเลเวล 20
//   จุดเริ่ม: ทั้งกลุ่มเริ่มที่จุดเดียวกัน เลือกจุดที่ได้ EXP มากสุดระหว่างจุดโผล่ประตูเลเวลต่ำกับจุดมอนที่ล่าได้ทุกจุด (กลุ่มไปตั้งที่แคมป์มอนเอง)
//   ถ้าเริ่มที่ประตูเท่านั้น การเลือกตัวที่ดีที่สุดทีละตัวจะติดอยู่กับมอนตัวเดี่ยวระหว่างทางและไม่ไปถึงแคมป์
//   ผล "หลัง" จึงต่ำกว่า "ก่อน" ได้ทั้งที่มอนมีแต่เพิ่มขึ้น (G6.78 รอบ 2 ใช้กับกลุ่มด้วย · รอบ 1 ใช้กับคนเดียวเท่านั้น)
import { FARM_CROWD, farmCrowdPlans, farmPackDef } from "../packages/shared/src/data/farm-crowd.ts";
import { AMBER_SITES, CAMP_SITES, FOREST_SITES, MILL_SITES, STAIRS_SITES, TOWER_SITES } from "../packages/shared/src/data/forest-monsters.ts";
import { MAIN_QUEST_SITES } from "../packages/shared/src/data/main-quests.ts";
import { AMBER_ROOT, CARAVAN_CAMP, FOREST_STAIRS, HOLLOWWOOD_01, WATCHTOWER, WINDMILL_BLUFF, type MapLayout } from "../packages/shared/src/data/maps.ts";
import { MEADOW_CROWD_RESPAWN_MS, MEADOW_LOOSE_SITES, MEADOW_PACK_SITES, meadowSiteDef, meadowStart } from "../packages/shared/src/data/meadow-crowd.ts";
import { MAX_LEVEL, playerMaxHp } from "../packages/shared/src/data/progression.ts";
import { PLAYER } from "../packages/shared/src/data/player.ts";
import { sellPriceOf } from "../packages/shared/src/data/shop.ts";
import type { MonsterTypeDef } from "../packages/shared/src/data/slime.ts";
import type { YoungleafSite } from "../packages/shared/src/data/youngleaf.ts";
import { compileCollision } from "../packages/shared/src/rules/collision.ts";
import { planYoungleaf } from "../packages/server/src/rooms/spawns.ts";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const MINUTES = Number(opt("minutes", "60"));
// (G6.100) ก่อน = ฝูงอย่างเดียว หลัง = ฝูง + ตัวเดี่ยวและคู่
const LOOSE = args.includes("--loose");
const FIGHT = args.includes("--fight") ? Number(opt("fight", "20")) : undefined;
const MAPS = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const PLAYER_COUNTS = [1, 10, 30];

const HIT = (lv: number) => 27 + 1.5 * (lv - 1);
const HITS_PER_S = 3.5;
const OVERHEAD_S = 1;
const SPEED = PLAYER.walkSpeed / 1.25;

/** โอกาสได้แต่ละชิ้นต่อการฆ่า 1 ตัว ตามกติกาของ rollDrops (packages/shared/src/rules/combat.ts) */
export function dropOdds(table: MonsterTypeDef["drops"]): Map<string, number> {
  const out = new Map<string, number>();
  const add = (id: string, p: number) => out.set(id, (out.get(id) ?? 0) + p);
  const first = table[0]?.itemTypeId ?? "";
  // บันไดป่า หอคอย ค่ายกระโจม กังหัน รากอำพัน: สุ่มครั้งเดียว ชิ้นใดชิ้นหนึ่งตามโอกาสที่เก็บไว้
  if (["fs-", "wt-", "cc-", "wb-", "ag-"].some((p) => first.startsWith(p))) {
    for (const r of table) add(r.itemTypeId, r.chance);
    return out;
  }
  let rest = 1;
  let rows = table;
  // ป่าโพรงไม้: ของหายากประจำแมพสุ่มก่อนครั้งเดียว แล้วจึงสุ่มแถวที่เหลือ
  if (first.startsWith("hw-")) {
    for (const r of table) if (r.pool === "mapRare") add(r.itemTypeId, r.chance);
    rest = 1 - table.filter((r) => r.pool === "mapRare").reduce((t, r) => t + r.chance, 0);
    rows = table.filter((r) => r.pool !== "mapRare");
  }
  // ทุกแถวสุ่มแยกกัน ได้ชิ้นที่โอกาสน้อยสุดในแถวที่ติด (เท่ากันได้แถวแรก)
  const order = rows.map((r, i) => ({ r, i })).sort((a, b) => a.r.chance - b.r.chance || a.i - b.i);
  let none = 1;
  for (const { r } of order) {
    add(r.itemTypeId, rest * none * r.chance);
    none *= 1 - r.chance;
  }
  return out;
}

/** เหรียญเฉลี่ยต่อการฆ่า 1 ตัว ถ้าขายของที่ได้ทุกชิ้นให้ร้าน */
export function coinsPerKill(def: Pick<MonsterTypeDef, "drops">): number {
  let total = 0;
  for (const [id, p] of dropOdds(def.drops)) total += p * (sellPriceOf(id) ?? 0);
  return total;
}

/**
 * (G6.100) เหรียญเฉลี่ยจากการฆ่ามอนชุดนี้ (หนึ่งค่าต่อหนึ่งตัว) ถ้าเก็บและขายทุกชิ้น · ไม่ขึ้นกับดวงของรอบนั้น
 * ใช้เทียบกำไรก่อนและหลังใน tools/farm-fair-sim.mts: ของที่ได้จริงใน 3 นาทีต่างกันได้ 4 เท่าเพราะของหายากชิ้นเดียว
 */
export function averageLoot(killed: readonly Pick<MonsterTypeDef, "drops">[]): number {
  return killed.reduce((t, def) => t + coinsPerKill(def), 0);
}

interface Mon {
  x: number;
  y: number;
  level: number;
  hp: number;
  exp: number;
  coins: number;
  respawnS: number;
  readyAt: number;
}

const mon = (def: MonsterTypeDef, home: { x: number; y: number }): Mon => ({
  x: home.x, y: home.y, level: def.level!, hp: def.maxHp + (def.shield?.max ?? 0), exp: def.exp, coins: coinsPerKill(def), respawnS: def.respawnMs / 1000, readyAt: 0,
});

interface Income {
  kills: number;
  exp: number;
  coins: number;
}

/** ผู้เล่น players คน Lv lv ล่าในแมพนี้ seconds วินาที · คืน EXP เหรียญ และจำนวนตัวเฉลี่ยต่อคน */
function run(mons: Mon[], start: { x: number; y: number }, players: number, lv: number, seconds: number): Income {
  for (const m of mons) m.readyAt = 0;
  const hunters = Array.from({ length: players }, () => ({ x: start.x, y: start.y, freeAt: 0, kills: 0, exp: 0, coins: 0 }));
  const pool = mons.filter((m) => Math.abs(m.level - lv) <= 1);
  if (!pool.length) return { kills: 0, exp: 0, coins: 0 };
  for (;;) {
    const h = hunters.reduce((a, b) => (b.freeAt < a.freeAt ? b : a));
    if (h.freeAt >= seconds) break;
    let best: Mon | undefined;
    let bestDone = Infinity;
    let bestRate = -1;
    for (const m of pool) {
      const arrive = h.freeAt + Math.hypot(m.x - h.x, m.y - h.y) / SPEED;
      const end = Math.max(arrive, m.readyAt) + Math.ceil(m.hp / HIT(lv)) / HITS_PER_S + OVERHEAD_S;
      const rate = m.exp / (end - h.freeAt);
      if (rate > bestRate) [best, bestDone, bestRate] = [m, end, rate];
    }
    best!.readyAt = bestDone + best!.respawnS;
    h.freeAt = bestDone;
    [h.x, h.y] = [best!.x, best!.y];
    if (bestDone > seconds) break;
    h.kills++;
    h.exp += best!.exp;
    h.coins += best!.coins;
  }
  const avg = (k: "kills" | "exp" | "coins") => hunters.reduce((t, h) => t + h[k], 0) / hunters.length;
  return { kills: avg("kills"), exp: avg("exp"), coins: avg("coins") };
}

interface Setup {
  name: string;
  start: { x: number; y: number };
  before: Mon[];
  after: Mon[];
  levels: [number, number];
  /** ชนิดของ Codex ในแมพ (ไม่ซ้ำ) สำหรับ --fight */
  defs?: MonsterTypeDef[];
}

function farmSetup(layout: MapLayout, codex: readonly YoungleafSite[], name: string): Setup {
  const farm = FARM_CROWD[layout.id]!;
  const old = planYoungleaf(compileCollision(layout), layout.spawn, codex);
  // (G6.83 G6.95) จุดเดิมที่ย้าย (ทับตัวอื่น หรือเข้าฝูง) ใช้บ้านใหม่แบบห้อง · ค่ามอนแบบห้อง (farmPackDef)
  // (G6.100) --loose: ก่อน = ฝูง · หลัง = ฝูง + ตัวเดี่ยวและคู่ · ค่าเริ่ม: ก่อน = จุดของ Codex · หลัง = ทุกตัวในห้อง
  const room = (loose: boolean) => [...old.map((p) => mon(farmPackDef(layout.id, p.def), farm.moved?.[p.id] ?? p.home)), ...farmCrowdPlans(layout.id).filter((p) => loose || !p.def.loose).map((p) => mon(p.def, p.home))];
  const before = LOOSE ? room(false) : old.map((p) => mon(p.def, p.home));
  const after = room(true);
  const levels = old.map((p) => p.def.level!);
  const lo = Math.min(...levels);
  const defs = [...new Map(old.map((p) => [p.def.typeId, p.def])).values()].sort((a, b) => a.level! - b.level! || a.typeId.localeCompare(b.typeId));
  return { name, start: layout.links!.find((l) => l.id === farm.entrance)!.arrive, before, after, levels: [lo === MAX_LEVEL + 1 ? MAX_LEVEL : lo, Math.max(...levels)], defs };
}

/** ผู้เล่น Lv lv สู้ตัวนี้ตัวเดียว ยืนตีไม่หลบ ไม่มีอุปกรณ์: เวลาที่ใช้ และดาเมจที่โดน (มอนเริ่มท่าแรกทันทีที่อยู่ในระยะ ท่าถัดไปหลัง cooldownMs) */
function fight(def: MonsterTypeDef, lv: number) {
  const hp = def.maxHp + (def.shield?.max ?? 0);
  const seconds = Math.ceil(hp / HIT(lv)) / HITS_PER_S;
  let t = 0;
  let damage = 0;
  let swings = 0;
  for (let i = 0; ; i++) {
    const step = def.attackCycle[i % def.attackCycle.length];
    if (!step) break;
    const beatAt = t + (step.move.beats[0]?.atMs ?? 0) / 1000;
    if (beatAt > seconds) break;
    for (const b of step.move.beats) if (t + b.atMs / 1000 <= seconds) damage += b.damage ?? 0;
    swings++;
    t += step.move.cooldownMs / 1000;
  }
  return { hp, seconds, swings, damage };
}

const SETUPS: Record<string, () => Setup> = {
  "hollowwood-01": () => farmSetup(HOLLOWWOOD_01, FOREST_SITES, "ป่าโพรงไม้"),
  "forest-stairs-01": () => farmSetup(FOREST_STAIRS, STAIRS_SITES, "บันไดป่า"),
  "watchtower-01": () => farmSetup(WATCHTOWER, TOWER_SITES, "หอคอย"),
  "caravan-camp-01": () => farmSetup(CARAVAN_CAMP, CAMP_SITES, "ค่ายกระโจม"),
  "windmill-bluff-01": () => farmSetup(WINDMILL_BLUFF, MILL_SITES, "กังหันกลางผา"),
  "amber-root-01": () => farmSetup(AMBER_ROOT, AMBER_SITES, "ป่ารากอำพัน"),
  // ทุ่งใบอ่อนหลัง G6.76 (ก่อน = 32 จุดเควสหลัก 8 วิ) ไว้เทียบแมพข้างเคียง
  "meadow-01": () => ({
    name: "ทุ่งใบอ่อน",
    start: meadowStart(),
    before: LOOSE ? MEADOW_PACK_SITES.map((s) => mon(meadowSiteDef(s, MEADOW_CROWD_RESPAWN_MS), s)) : MAIN_QUEST_SITES.map((s) => mon(meadowSiteDef(s), s)),
    // (G6.92) ตำแหน่งจริงในกลุ่ม (32 จุดเควสย้ายเข้ากลุ่ม) · (G6.100) รวมตัวเดี่ยวและคู่
    after: [...MEADOW_PACK_SITES, ...MEADOW_LOOSE_SITES].map((s) => mon(meadowSiteDef(s, MEADOW_CROWD_RESPAWN_MS), s)),
    levels: [1, 12],
  }),
};

const per = (v: number) => Math.round((v / MINUTES) * 60);
// ไฟล์อื่นนำเข้าฟังก์ชันได้โดยไม่พิมพ์รายงาน
const DIRECT = !!process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
for (const id of !DIRECT ? [] : MAPS.length ? MAPS : ["hollowwood-01", "forest-stairs-01"]) {
  const s = SETUPS[id]!();
  if (FIGHT !== undefined) {
    console.log(`\n${s.name} (${id}) · ผู้เล่น Lv ${FIGHT} HP ${playerMaxHp(FIGHT)} ดาเมจต่อครั้ง ${HIT(FIGHT).toFixed(1)} สู้ทีละตัว ยืนตีไม่หลบ ไม่มีอุปกรณ์`);
    console.log(`| มอน | HP+โล่ | ตีตาย (วิ) | โดน (ครั้ง) | ดาเมจที่โดน | % ของ HP | EXP |`);
    console.log(`|---|---|---|---|---|---|---|`);
    for (const d of s.defs ?? []) {
      const r = fight(d, FIGHT);
      console.log(`| ${d.codexKey} Lv${d.level} | ${r.hp} | ${r.seconds.toFixed(1)} | ${r.swings} | ${r.damage} | ${Math.round((r.damage / playerMaxHp(FIGHT)) * 100)}% | ${d.exp} |`);
    }
    continue;
  }
  console.log(`\n${s.name} (${id}) · ก่อน ${s.before.length} ตัว · หลัง ${s.after.length} ตัว · ช่วงละ ${MINUTES} นาที · ค่าต่อคนต่อชั่วโมง`);
  console.log(`| Lv | ตัว Lv±1 ก่อน → หลัง | ${PLAYER_COUNTS.map((n) => `EXP ${n} คน`).join(" | ")} | ${PLAYER_COUNTS.map((n) => `เหรียญ ${n} คน`).join(" | ")} |`);
  console.log(`|---|---|${PLAYER_COUNTS.map(() => "---|").join("")}${PLAYER_COUNTS.map(() => "---|").join("")}`);
  for (let lv = s.levels[0]; lv <= s.levels[1]; lv++) {
    const nb = s.before.filter((m) => Math.abs(m.level - lv) <= 1).length;
    const na = s.after.filter((m) => Math.abs(m.level - lv) <= 1).length;
    // ทั้งกลุ่มเริ่มที่จุดเดียวกัน: จุดที่ดีที่สุดระหว่างจุดโผล่ประตูกับจุดมอนที่ล่าได้
    const best = (mons: Mon[], n: number) => [s.start, ...mons.filter((m) => Math.abs(m.level - lv) <= 1)].map((p) => run(mons, p, n, lv, MINUTES * 60))
      .reduce<Income>((a, b) => (b.exp > a.exp ? b : a), { kills: 0, exp: 0, coins: 0 });
    const cells = PLAYER_COUNTS.map((n): [Income, Income] => [best(s.before, n), best(s.after, n)]);
    const exp = cells.map(([b, a]) => `${per(b.exp)} → ${per(a.exp)}`);
    const coins = cells.map(([b, a]) => `${per(b.coins)} → ${per(a.coins)}`);
    console.log(`| ${lv}${lv > MAX_LEVEL ? "*" : ""} | ${nb} → ${na} | ${exp.join(" | ")} | ${coins.join(" | ")} |`);
  }
}
