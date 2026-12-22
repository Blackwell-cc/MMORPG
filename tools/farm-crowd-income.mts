// (G6.78 แชมป์ ทีม H 23 ธ.ค. 2026) ประมาณ EXP และเหรียญต่อชั่วโมงในแมพฟาร์ม ก่อน (จุดของ Codex เกิดใหม่ 8 วิ) เทียบหลัง
// (จุดเดิม + จุดเพิ่มของ farm-crowd.ts เกิดใหม่ 4 วิ) ที่ผู้เล่น 1, 10, 30 คน · เป็นการคำนวณ ไม่ใช่การวัดจากผู้เล่นจริง
// ค่ามอน (HP โล่ EXP ตารางของ) ตัวเดียวกับเซิร์ฟเวอร์ · เหรียญ = ราคารับซื้อของร้าน (sellPriceOf) × โอกาสได้ของแต่ละชิ้นตาม rollDrops
// (ได้ของไม่เกิน 1 ชิ้นต่อตัว) สมมติขายทุกชิ้น · ไม่สุ่ม ผลเดิมทุกครั้ง
//
//   node --import tsx tools/farm-crowd-income.mts [hollowwood-01 forest-stairs-01 meadow-01] [--minutes 60]
//
// แบบผู้เล่น (เหมือน tools/meadow-crowd-income.mts ของ G6.76):
//   ตีปกติแบบ Warrior ไม่ใช้สกิล ไม่ลงแต้ม ไม่มีอุปกรณ์: ดาเมจต่อครั้ง 27 + 1.5 × (Lv − 1) · 3.5 ครั้งต่อวินาที · โล่นับรวมกับ HP
//   ต่อตัวเสียเวลาเพิ่ม 1 วินาที (เข้าระยะ เก็บของ) · เดิน 220 px/วิ ÷ 1.25 (อ้อมต้นไม้ หิน) · ล่ามอน Lv−1 ถึง Lv+1
//   เลือกตัวถัดไปที่ได้ EXP ต่อวินาทีมากสุด (เดิน รอเกิดใหม่ ตี) · หลายคนเริ่มพร้อมกันที่จุดโผล่ประตูเลเวลต่ำ แย่งตัวเดียวกันไม่ได้
//   (คนที่ตัดสินใจก่อนได้ก่อน ตัวนั้นว่างอีกเมื่อเกิดใหม่) · เลเวลคงที่ตลอดชั่วโมง (วัดรายเลเวล) · เพดานเลเวล 20
//   เล่นคนเดียว: เริ่มที่จุดมอนที่ให้ EXP มากสุด (คนเดียวไปยืนกลางแคมป์มอนเอง) · ถ้าเริ่มที่ประตู การเลือกตัวที่ดีที่สุดทีละตัว
//   จะติดอยู่กับมอนตัวเดี่ยวระหว่างทางและไม่ไปถึงแคมป์ ผล "หลัง" ของคนเดียวจึงต่ำกว่า "ก่อน" ทั้งที่มอนมีแต่เพิ่มขึ้น
import { FARM_CROWD, FARM_CROWD_RESPAWN_MS, farmCrowdPlans } from "../packages/shared/src/data/farm-crowd.ts";
import { FOREST_SITES, STAIRS_SITES } from "../packages/shared/src/data/forest-monsters.ts";
import { MAIN_QUEST_SITES } from "../packages/shared/src/data/main-quests.ts";
import { FOREST_STAIRS, HOLLOWWOOD_01, type MapLayout } from "../packages/shared/src/data/maps.ts";
import { MEADOW_CROWD_RESPAWN_MS, MEADOW_CROWD_SITES, meadowSiteDef, meadowStart } from "../packages/shared/src/data/meadow-crowd.ts";
import { MAX_LEVEL } from "../packages/shared/src/data/progression.ts";
import { PLAYER } from "../packages/shared/src/data/player.ts";
import { sellPriceOf } from "../packages/shared/src/data/shop.ts";
import type { MonsterTypeDef } from "../packages/shared/src/data/slime.ts";
import type { YoungleafSite } from "../packages/shared/src/data/youngleaf.ts";
import { compileCollision } from "../packages/shared/src/rules/collision.ts";
import { planYoungleaf } from "../packages/server/src/rooms/spawns.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const MINUTES = Number(opt("minutes", "60"));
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
export function coinsPerKill(def: MonsterTypeDef): number {
  let total = 0;
  for (const [id, p] of dropOdds(def.drops)) total += p * (sellPriceOf(id) ?? 0);
  return total;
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
}

function farmSetup(layout: MapLayout, codex: readonly YoungleafSite[], name: string): Setup {
  const farm = FARM_CROWD[layout.id]!;
  const old = planYoungleaf(compileCollision(layout), layout.spawn, codex);
  const before = old.map((p) => mon(p.def, p.home));
  const after = [...old.map((p) => mon({ ...p.def, respawnMs: FARM_CROWD_RESPAWN_MS }, p.home)), ...farmCrowdPlans(layout.id).map((p) => mon(p.def, p.home))];
  const levels = old.map((p) => p.def.level!);
  return { name, start: layout.links!.find((l) => l.id === farm.entrance)!.arrive, before, after, levels: [Math.min(...levels), Math.min(MAX_LEVEL, Math.max(...levels))] };
}

const SETUPS: Record<string, () => Setup> = {
  "hollowwood-01": () => farmSetup(HOLLOWWOOD_01, FOREST_SITES, "ป่าโพรงไม้"),
  "forest-stairs-01": () => farmSetup(FOREST_STAIRS, STAIRS_SITES, "บันไดป่า"),
  // ทุ่งใบอ่อนหลัง G6.76 (ก่อน = 32 จุดเควสหลัก 8 วิ) ไว้เทียบแมพข้างเคียง
  "meadow-01": () => ({
    name: "ทุ่งใบอ่อน",
    start: meadowStart(),
    before: MAIN_QUEST_SITES.map((s) => mon(meadowSiteDef(s), s)),
    after: [...MAIN_QUEST_SITES, ...MEADOW_CROWD_SITES].map((s) => mon(meadowSiteDef(s, MEADOW_CROWD_RESPAWN_MS), s)),
    levels: [1, 12],
  }),
};

const per = (v: number) => Math.round((v / MINUTES) * 60);
for (const id of MAPS.length ? MAPS : ["hollowwood-01", "forest-stairs-01"]) {
  const s = SETUPS[id]!();
  console.log(`\n${s.name} (${id}) · ก่อน ${s.before.length} ตัว · หลัง ${s.after.length} ตัว · ช่วงละ ${MINUTES} นาที · ค่าต่อคนต่อชั่วโมง`);
  console.log(`| Lv | ตัว Lv±1 ก่อน → หลัง | ${PLAYER_COUNTS.map((n) => `EXP ${n} คน`).join(" | ")} | ${PLAYER_COUNTS.map((n) => `เหรียญ ${n} คน`).join(" | ")} |`);
  console.log(`|---|---|${PLAYER_COUNTS.map(() => "---|").join("")}${PLAYER_COUNTS.map(() => "---|").join("")}`);
  for (let lv = s.levels[0]; lv <= s.levels[1]; lv++) {
    const nb = s.before.filter((m) => Math.abs(m.level - lv) <= 1).length;
    const na = s.after.filter((m) => Math.abs(m.level - lv) <= 1).length;
    // คนเดียว: จุดเริ่มที่ดีที่สุดในจุดมอนที่ล่าได้ · หลายคน: เริ่มที่ประตูพร้อมกัน
    const solo = (mons: Mon[]) => mons.filter((m) => Math.abs(m.level - lv) <= 1).map((m) => run(mons, m, 1, lv, MINUTES * 60))
      .reduce<Income>((a, b) => (b.exp > a.exp ? b : a), { kills: 0, exp: 0, coins: 0 });
    const cells = PLAYER_COUNTS.map((n): [Income, Income] => (n === 1 ? [solo(s.before), solo(s.after)] : [run(s.before, s.start, n, lv, MINUTES * 60), run(s.after, s.start, n, lv, MINUTES * 60)]));
    const exp = cells.map(([b, a]) => `${per(b.exp)} → ${per(a.exp)}`);
    const coins = cells.map(([b, a]) => `${per(b.coins)} → ${per(a.coins)}`);
    console.log(`| ${lv} | ${nb} → ${na} | ${exp.join(" | ")} | ${coins.join(" | ")} |`);
  }
}
