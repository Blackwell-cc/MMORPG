// (G4.20 · แชมป์ ทีม H 19 ธ.ค. 2026) ตารางค่าพลัง Warrior จากโค้ดจริง สำหรับ coord/warrior-stats-proposal.md
// วัด "เกมวันนี้" (สวิตช์ปิด) เทียบข้อเสนอ (สวิตช์เปิด) ด้วยฟังก์ชันเดียวกับเซิร์ฟเวอร์: rollPlayerDamage applyShieldHit warriorCombatStats
//
//   node --import tsx tools/warrior-stats-table.mts
//
// ตีปกติคลิกรัว (คอมโบ 3 จังหวะวน ท่าต่อท่าไม่มีช่องว่าง) · ไม่คิดคริติคอล (5% ×1.5 เพิ่มเฉลี่ย ~2.5% เท่ากันทุกแถว)
// มอนมีโล่: ดาเมจหักโล่ก่อน โล่แตกแล้วสตัน ระหว่างสตันดาเมจเข้า HP เพิ่ม bonusPct (กติกาเดียวกับห้อง)
import { WARRIOR_LINE } from "../packages/shared/src/data/combat-stats.ts";
import { GROWTH } from "../packages/shared/src/data/growth.ts";
import { MONSTER_TYPES, type MonsterTypeDef } from "../packages/shared/src/data/slime.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_SKILL1 } from "../packages/shared/src/data/warrior.ts";
import { rollPlayerDamage } from "../packages/shared/src/rules/combat.ts";
import { attackFactor, defendedDamage, warriorCombatStats } from "../packages/shared/src/rules/derived-stats.ts";
import { applyShieldHit } from "../packages/shared/src/rules/monster-shield.ts";
import type { StatBlock } from "../packages/shared/src/services.ts";

const noCrit = () => 0.999;
const base = GROWTH.stats.base;
const cap = GROWTH.stats.max;
const pointsAt = (level: number) => GROWTH.statPoints.start + GROWTH.statPoints.perLevel * (level - 1);
const monsters = Object.values(MONSTER_TYPES) as MonsterTypeDef[];
const pct = (a: number, b: number) => (b === 0 ? "—" : `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}%`);

type Build = "none" | "strvit" | "vit" | "str";
const BUILD_NAME: Record<Build, string> = { none: "ไม่ลงแต้ม", strvit: "STR/VIT 2:1", vit: "VIT ก่อน (แทงก์)", str: "STR ล้วน" };

/** แต้มที่ลงตามแบบ ณ เลเวลนั้น (เพดานสเตตัส 99 รวมค่าเริ่มต้น · เกินเพดานย้ายไปอีกค่า ส่วนที่เหลือลง DEX ซึ่งยังไม่มีผล) */
function allocate(build: Build, level: number): StatBlock {
  const s = { ...base };
  if (build === "none") return s;
  let left = pointsAt(level);
  const put = (k: "str" | "vit", n: number) => {
    const add = Math.max(0, Math.min(n, cap - s[k], left));
    s[k] += add;
    left -= add;
  };
  if (build === "strvit") {
    const str = Math.round((left * 2) / 3);
    put("str", str);
    put("vit", left);
    put("str", left);
  } else if (build === "vit") {
    put("vit", left);
    put("str", left);
  } else {
    put("str", left);
    put("vit", left);
  }
  s.dex += left;
  return s;
}

const jobFor = (level: number) => (level >= 10 ? "warrior" : "hunter-trainee");

/** ตัวคูณดาเมจ: ปิด = undefined (ตัวคูณเลเวลเดิม) · เปิด = ATK ÷ 50 */
function factorOf(live: boolean, level: number, stats: StatBlock, jobId = "hunter-trainee"): number | undefined {
  return live ? attackFactor(warriorCombatStats({ level, jobId, stats }, true).atk) : undefined;
}

/** ตีปกติรัวจนตาย: จำนวนครั้งและเวลา (วินาที) นับจากคลิกแรก */
function comboKill(mon: MonsterTypeDef, level: number, factor: number | undefined) {
  let t = { hp: mon.maxHp, shield: mon.shield?.max ?? 0, stunUntil: 0 };
  let start = 0;
  for (let n = 0; n < 500; n++) {
    const move = WARRIOR_BASIC_COMBO[n % WARRIOR_BASIC_COMBO.length]!;
    const beat = move.beats[0]!;
    const at = start + beat.atMs;
    const dmg = rollPlayerDamage({ baseDamage: beat.damage, level, rng: noCrit, criticalChance: 0, criticalMultiplier: 1.5, attackFactor: factor }).damage;
    const r = applyShieldHit(t, mon.shield, dmg, at);
    t = { hp: r.hpAfter, shield: r.shieldAfter, stunUntil: r.stunUntil };
    if (r.killed) return { hits: n + 1, sec: at / 1000 };
    start += move.durationMs;
  }
  return { hits: Infinity, sec: Infinity };
}

/** ดาบกวาดกี่ครั้งถึงตาย (ไม่นับคูลดาวน์ · โล่และสตันตามจริง ทุกครั้งห่าง 1.28 วินาที) */
function sweepKill(mon: MonsterTypeDef, level: number, factor: number | undefined) {
  let t = { hp: mon.maxHp, shield: mon.shield?.max ?? 0, stunUntil: 0 };
  const beat = WARRIOR_SKILL1.beats[0]!;
  for (let n = 0; n < 200; n++) {
    const at = n * WARRIOR_SKILL1.cooldownMs + beat.atMs;
    const dmg = rollPlayerDamage({ baseDamage: beat.damage, level, rng: noCrit, criticalChance: 0, criticalMultiplier: 1.5, attackFactor: factor }).damage;
    const r = applyShieldHit(t, mon.shield, dmg, at);
    t = { hp: r.hpAfter, shield: r.shieldAfter, stunUntil: r.stunUntil };
    if (r.killed) return n + 1;
  }
  return Infinity;
}

/** ท่าตีหลักของมอน (สไลม์: ชน) */
const monsterHit = (mon: MonsterTypeDef) => mon.attackCycle[0]!.move.beats[0]!.damage;

/** มอนตีกี่ครั้งเราถึงล้ม (ไม่ตั้งโล่ ไม่ฟื้น) */
function hitsToDown(mon: MonsterTypeDef, level: number, live: boolean, stats: StatBlock, jobId = "hunter-trainee") {
  const c = warriorCombatStats({ level, jobId, stats }, live);
  const dmg = live ? defendedDamage(monsterHit(mon), c.def) : monsterHit(mon);
  return { taken: dmg, hits: Math.ceil(c.maxHp / dmg) };
}

const out: string[] = [];
const line = (s = "") => out.push(s);
const row = (cells: (string | number)[]) => line(`| ${cells.join(" | ")} |`);

// ---------- 1. เกมวันนี้ (สวิตช์ปิด) ----------
line("### 1. เกมวันนี้: ตีปกติรัวกี่ครั้งถึงตาย (วินาที) · ไม่ลงแต้ม ดาบเริ่มต้น");
line();
row(["มอน (Lv · HP + โล่)", "Lv 1", "Lv 3", "Lv 5", "ดาบกวาด Lv 1"]);
row(["---", "---", "---", "---", "---"]);
for (const m of monsters) {
  const cells = [1, 3, 5].map((L) => {
    const k = comboKill(m, L, undefined);
    return `${k.hits} ครั้ง ${k.sec.toFixed(2)} วิ`;
  });
  row([`${m.name} (Lv ${m.level ?? 1} · ${m.maxHp} + ${m.shield?.max ?? 0})`, ...cells, `${sweepKill(m, 1, undefined)} ครั้ง`]);
}
line();

// ---------- 2. Lv 1 สวิตช์เปิด เทียบวันนี้ ----------
line("### 2. สวิตช์เปิดที่ Lv 1–5 เทียบเกมวันนี้ (ตีปกติรัว · ครั้ง / วินาที)");
line();
row(["มอน", "Lv 1 วันนี้", "Lv 1 เปิด ไม่ลงแต้ม", "Lv 1 เปิด STR +5", "Lv 3 เปิด STR/VIT", "Lv 5 วันนี้", "Lv 5 เปิด STR/VIT", "Lv 5 เปิด STR ล้วน"]);
row(["---", "---", "---", "---", "---", "---", "---", "---"]);
let worst = 0;
for (const m of monsters) {
  const today1 = comboKill(m, 1, undefined);
  const on1 = comboKill(m, 1, factorOf(true, 1, base));
  const str5 = comboKill(m, 1, factorOf(true, 1, allocate("str", 1)));
  const on3 = comboKill(m, 3, factorOf(true, 3, allocate("strvit", 3)));
  const today5 = comboKill(m, 5, undefined);
  const on5 = comboKill(m, 5, factorOf(true, 5, allocate("strvit", 5)));
  const str5L = comboKill(m, 5, factorOf(true, 5, allocate("str", 5)));
  worst = Math.max(worst, Math.abs(on1.hits - today1.hits) / today1.hits);
  const c = (k: { hits: number; sec: number }) => `${k.hits} / ${k.sec.toFixed(2)}`;
  row([m.name, c(today1), c(on1), c(str5), c(on3), c(today5), c(on5), c(str5L)]);
}
line();
line(`Lv 1 ไม่ลงแต้ม สวิตช์เปิดต่างจากวันนี้มากสุด ${Math.round(worst * 100)}% (เป้า ≤ 10%)`);
line();

// ---------- 3. ตารางเติบโต ----------
const LEVELS = [1, 5, 10, 20, 30, 50];
for (const build of ["strvit", "vit"] as Build[]) {
  line(`### 3${build === "strvit" ? "ก" : "ข"}. ${BUILD_NAME[build]} · Lv 1–9 ฮันเตอร์ฝึกหัด · Lv 10 ขึ้นไปเปลี่ยนเป็นนักรบที่ Lv 10`);
  line();
  row(["Lv", "แต้ม (STR / VIT)", "ATK", "DEF", "MATK", "MDEF", "HP", "ฟันจังหวะแรก / ดาบกวาด", "รับดาเมจ (× ของ Lv 1)", "ดาเมจเทียบไม่ลงแต้ม", "HP เทียบไม่ลงแต้ม"]);
  row(["---", "---", "---", "---", "---", "---", "---", "---", "---", "---", "---"]);
  for (const L of LEVELS) {
    const job = jobFor(L);
    const s = allocate(build, L);
    const c = warriorCombatStats({ level: L, jobId: job, stats: s }, true);
    const plain = warriorCombatStats({ level: L, jobId: job, stats: base }, true);
    const f = attackFactor(c.atk);
    const slash = Math.round(WARRIOR_BASIC_COMBO[0]!.beats[0]!.damage * f);
    const sweep = Math.round(WARRIOR_SKILL1.beats[0]!.damage * f);
    const taken = (defendedDamage(1000, c.def) / 1000).toFixed(2);
    row([L, `${pointsAt(L)} (${s.str - base.str} / ${s.vit - base.vit})`, c.atk, c.def, c.matk, c.mdef, c.maxHp, `${slash} / ${sweep}`, taken, pct(c.atk, plain.atk), pct(c.maxHp, plain.maxHp)]);
  }
  line();
}

// ---------- 4. ไม่ลงแต้ม: ข้อเสนอเทียบตัวคูณเดิม ----------
line("### 4. ไม่ลงแต้ม: ข้อเสนอเทียบสูตรเดิมยืดต่อ (ตัวคูณดาเมจ +6%/Lv · HP +12/Lv)");
line();
row(["Lv", "อาชีพ", "ATK (เดิมยืด)", "HP (เดิมยืด)", "DEF", "รับดาเมจ × "]);
row(["---", "---", "---", "---", "---", "---"]);
for (const L of LEVELS) {
  const c = warriorCombatStats({ level: L, jobId: jobFor(L), stats: base }, true);
  const old = warriorCombatStats({ level: L, jobId: "hunter-trainee", stats: base }, false);
  row([L, jobFor(L) === "warrior" ? "นักรบ" : "ฮันเตอร์ฝึกหัด", `${c.atk} (${old.atk})`, `${c.maxHp} (${old.maxHp})`, c.def, (defendedDamage(1000, c.def) / 1000).toFixed(2)]);
}
line();

// ---------- 5. โดนมอนตี ----------
line("### 5. มอนทุ่งตีกี่ครั้งเราถึงล้ม (ท่าหลัก ไม่ตั้งโล่ ไม่ฟื้น) · ดาเมจต่อครั้งในวงเล็บ");
line();
row(["มอน (ท่า · ดาเมจ)", "Lv 1 วันนี้", "Lv 1 เปิด", "Lv 5 วันนี้", "Lv 5 เปิด STR/VIT", "Lv 5 เปิด VIT ก่อน", "Lv 10 วันนี้", "Lv 10 เปิด STR/VIT"]);
row(["---", "---", "---", "---", "---", "---", "---", "---"]);
for (const m of monsters) {
  const c = (h: { taken: number; hits: number }) => `${h.hits} (${h.taken})`;
  row([
    `${m.name} (${m.attackCycle[0]!.move.name} ${monsterHit(m)})`,
    c(hitsToDown(m, 1, false, base)),
    c(hitsToDown(m, 1, true, base)),
    c(hitsToDown(m, 5, false, base)),
    c(hitsToDown(m, 5, true, allocate("strvit", 5))),
    c(hitsToDown(m, 5, true, allocate("vit", 5))),
    c(hitsToDown(m, 10, false, base)),
    c(hitsToDown(m, 10, true, allocate("strvit", 10), "hunter-trainee")),
  ]);
}
line();

// ---------- 6. สายอาชีพ ----------
line("### 6. สายอาชีพ (ชื่อตัวอย่าง V52 ยังไม่มีในเกม) · ไม่ลงแต้ม / STR/VIT 2:1");
line();
row(["อาชีพ", "Lv", "ATK", "DEF", "MATK", "MDEF", "HP", "ต่อเลเวลในช่วงนี้ (ATK DEF MATK MDEF HP)", "โบนัสตอนเปลี่ยน"]);
row(["---", "---", "---", "---", "---", "---", "---", "---", "---"]);
const sample: Record<string, number> = { "hunter-trainee": 10, warrior: 50, blade: 80, paladin: 80, master: 100, royal: 100 };
for (const j of WARRIOR_LINE) {
  const L = sample[j.id]!;
  const a = warriorCombatStats({ level: L, jobId: j.id, stats: base }, true);
  const b = warriorCombatStats({ level: L, jobId: j.id, stats: allocate("strvit", L) }, true);
  const p = j.perLevel;
  const o = j.onChange;
  row([`${j.name} (${j.english})`, L, `${a.atk} / ${b.atk}`, `${a.def} / ${b.def}`, `${a.matk} / ${b.matk}`, `${a.mdef} / ${b.mdef}`, `${a.maxHp} / ${b.maxHp}`,
    `${p.atk} ${p.def} ${p.matk} ${p.mdef} ${p.hp}`, j.tier === 0 ? "—" : `ATK +${o.atk} DEF +${o.def} MATK +${o.matk} MDEF +${o.mdef} HP +${o.hp}`]);
}
line();

console.log(out.join("\n"));
