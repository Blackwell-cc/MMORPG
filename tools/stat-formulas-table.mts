// ตารางเทียบสูตรสเตตัส (ข้อเสนอ ไม่ใช่ของจริงในเกม) · เจ้าของไฟล์: ลูกทีม ก (14 ธ.ค. 2026)
// อ่านตัวเลขจากโค้ดจริงทั้งหมด (ท่าดาบ สไลม์ HP ตามเลเวล ตัวคูณดาเมจตามเลเวล ค่าสเตตัสเริ่มต้น แต้มต่อเลเวล)
// แล้วคิดเวลาฆ่าสไลม์และ HP ของตัวเราตามสูตรแต่ละแบบ · ผลใช้ใน coord/stat-formulas-proposal.md
//
//   node --import tsx tools/stat-formulas-table.mts            (ตาราง markdown)
//
// ไม่คิดคริติคอล (โอกาส 5% ×1.5 ทำให้ดาเมจเฉลี่ยสูงขึ้นราว 2.5% ทุกแบบเท่ากัน) · ตีปกติคลิกต่อเนื่องไม่มีช่องว่าง (คอมโบ 3 จังหวะวน)
import { GROWTH } from "../packages/shared/src/data/growth.ts";
import { PLAYER } from "../packages/shared/src/data/player.ts";
import { playerAttackMultiplier, playerMaxHp } from "../packages/shared/src/data/progression.ts";
import { SLIME_LEAF } from "../packages/shared/src/data/slime.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_SKILL1 } from "../packages/shared/src/data/warrior.ts";
import { SLIME_BUMP, SLIME_SLAM } from "../packages/shared/src/data/slime.ts";
import { STAT_FORMULAS, statCombatNumbers } from "../packages/shared/src/rules/stat-formulas.ts";
import type { StatFormulaMode } from "../packages/shared/src/rules/stat-formulas.ts";

const LEVELS = [1, 5, 10];
const pointsAt = (level: number) => GROWTH.statPoints.start + GROWTH.statPoints.perLevel * (level - 1);
const combo = WARRIOR_BASIC_COMBO;
const sweep = WARRIOR_SKILL1;

/** ดาเมจหนึ่งครั้งตามสูตร (ไม่มีคริติคอล) · ใช้ round แบบเดียวกับ rollPlayerDamage */
function hit(base: number, level: number, mode: StatFormulaMode, addedStr: number): number {
  const n = statCombatNumbers(mode, level, { str: GROWTH.stats.base.str + addedStr, vit: GROWTH.stats.base.vit }, { str: addedStr, vit: 0 });
  return Math.max(1, Math.round((base + n.flatDamage) * playerAttackMultiplier(level) * n.damageFactor));
}

/** ตีปกติคลิกรัว: จำนวนครั้งและเวลาถึงครั้งที่ฆ่า (นับจากคลิกแรก) */
function comboKill(level: number, mode: StatFormulaMode, addedStr: number, hp = SLIME_LEAF.maxHp) {
  let t = 0;
  let left = hp;
  for (let n = 0; n < 200; n++) {
    const m = combo[n % combo.length]!;
    left -= hit(m.beats[0]!.damage, level, mode, addedStr);
    if (left <= 0) return { hits: n + 1, ms: t + m.beats[0]!.atMs };
    t += m.durationMs;
  }
  return { hits: Infinity, ms: Infinity };
}

function sweepHits(level: number, mode: StatFormulaMode, addedStr: number) {
  return Math.ceil(SLIME_LEAF.maxHp / hit(sweep.beats[0]!.damage, level, mode, addedStr));
}

function maxHp(level: number, mode: StatFormulaMode, addedVit: number) {
  const n = statCombatNumbers(mode, level, { str: GROWTH.stats.base.str, vit: GROWTH.stats.base.vit + addedVit }, { str: 0, vit: addedVit });
  return n.maxHp;
}

const bump = SLIME_BUMP.beats[0]!.damage;
const slam = SLIME_SLAM.beats[0]!.damage;
/** สไลม์ต้องโดนกี่ท่า (วน ชน ชน ทุบ) ถึงล้ม */
function slimeHitsToDown(hp: number) {
  const cycle = [bump, bump, slam];
  let n = 0;
  for (let left = hp; left > 0; n++) left -= cycle[n % 3]!;
  return n;
}

const modes = Object.keys(STAT_FORMULAS) as StatFormulaMode[];
const out: string[] = [];
out.push(`ข้อมูลจากโค้ด: สไลม์ HP ${SLIME_LEAF.maxHp} · ตีปกติ ${combo.map((m) => m.beats[0]!.damage).join("/")} (ท่านาน ${combo.map((m) => m.durationMs).join("/")} ms) · ดาบกวาด ${sweep.beats[0]!.damage} · สไลม์ตี ชน ${bump} ทุบ ${slam} · สเตตัสเริ่ม STR ${GROWTH.stats.base.str} VIT ${GROWTH.stats.base.vit} · แต้ม Lv1 ${pointsAt(1)} +${GROWTH.statPoints.perLevel}/เลเวล · ตัวคูณดาเมจตามเลเวล ${LEVELS.map((l) => playerAttackMultiplier(l).toFixed(2)).join("/")} · HP ตามเลเวล ${LEVELS.map(playerMaxHp).join("/")} · ฟื้น HP ${PLAYER.regenPerSecond * 100}%/วินาที`);
out.push("");
out.push("### เวลาฆ่าสไลม์ 1 ตัวด้วยตีปกติรัว (ครั้ง · วินาที) และดาบกวาดกี่ครั้ง");
out.push("");
out.push(`| แบบ | ${LEVELS.map((l) => `Lv ${l} STR +0`).join(" | ")} | ${LEVELS.map((l) => `Lv ${l} STR +${pointsAt(l)} (ลงหมด)`).join(" | ")} |`);
out.push(`|---|${LEVELS.map(() => "---").join("|")}|${LEVELS.map(() => "---").join("|")}|`);
for (const mode of modes) {
  const cell = (l: number, s: number) => {
    const k = comboKill(l, mode, s);
    return `${k.hits} ครั้ง ${(k.ms / 1000).toFixed(2)} วิ · กวาด ${sweepHits(l, mode, s)}`;
  };
  out.push(`| ${STAT_FORMULAS[mode].label} | ${LEVELS.map((l) => cell(l, 0)).join(" | ")} | ${LEVELS.map((l) => cell(l, pointsAt(l))).join(" | ")} |`);
}
out.push("");
out.push("### ดาเมจต่อวินาทีของตีปกติรัว (เทียบกับวันนี้ที่เลเวลเดียวกัน)");
out.push("");
out.push("สไลม์ตายใน 3–5 ครั้งทุกแบบ จำนวนครั้งจึงหยาบ ตัวนี้ละเอียดกว่า และใช้เทียบมอนที่ HP มากกว่าในอนาคต");
out.push("");
const cycleMs = combo.reduce((s, m) => s + m.durationMs, 0);
const dps = (l: number, mode: StatFormulaMode, s: number) => (combo.reduce((t, m) => t + hit(m.beats[0]!.damage, l, mode, s), 0) * 1000) / cycleMs;
out.push(`| แบบ | ${LEVELS.map((l) => `Lv ${l} +0`).join(" | ")} | ${LEVELS.map((l) => `Lv ${l} +${pointsAt(l)}`).join(" | ")} |`);
out.push(`|---|${LEVELS.map(() => "---").join("|")}|${LEVELS.map(() => "---").join("|")}|`);
for (const mode of modes) {
  const cell = (l: number, s: number) => {
    const v = dps(l, mode, s);
    const pct = Math.round((v / dps(l, "off", 0) - 1) * 100);
    return `${v.toFixed(0)}${pct === 0 ? "" : ` (${pct > 0 ? "+" : ""}${pct}%)`}`;
  };
  out.push(`| ${STAT_FORMULAS[mode].label} | ${LEVELS.map((l) => cell(l, 0)).join(" | ")} | ${LEVELS.map((l) => cell(l, pointsAt(l))).join(" | ")} |`);
}
out.push("");
out.push("### ดาเมจต่อครั้ง ฟันขวาง (จังหวะแรก 18) / ดาบกวาด (74)");
out.push("");
out.push(`| แบบ | ${LEVELS.map((l) => `Lv ${l} +0`).join(" | ")} | ${LEVELS.map((l) => `Lv ${l} +${pointsAt(l)}`).join(" | ")} |`);
out.push(`|---|${LEVELS.map(() => "---").join("|")}|${LEVELS.map(() => "---").join("|")}|`);
for (const mode of modes) {
  const cell = (l: number, s: number) => `${hit(combo[0]!.beats[0]!.damage, l, mode, s)} / ${hit(sweep.beats[0]!.damage, l, mode, s)}`;
  out.push(`| ${STAT_FORMULAS[mode].label} | ${LEVELS.map((l) => cell(l, 0)).join(" | ")} | ${LEVELS.map((l) => cell(l, pointsAt(l))).join(" | ")} |`);
}
out.push("");
out.push("### HP สูงสุด (และสไลม์ต้องโดนกี่ท่าถึงล้ม)");
out.push("");
out.push(`| แบบ | ${LEVELS.map((l) => `Lv ${l} VIT +0`).join(" | ")} | ${LEVELS.map((l) => `Lv ${l} VIT +${pointsAt(l)} (ลงหมด)`).join(" | ")} |`);
out.push(`|---|${LEVELS.map(() => "---").join("|")}|${LEVELS.map(() => "---").join("|")}|`);
for (const mode of modes) {
  const cell = (l: number, v: number) => {
    const hp = maxHp(l, mode, v);
    return `${hp} (${slimeHitsToDown(hp)} ท่า)`;
  };
  out.push(`| ${STAT_FORMULAS[mode].label} | ${LEVELS.map((l) => cell(l, 0)).join(" | ")} | ${LEVELS.map((l) => cell(l, pointsAt(l))).join(" | ")} |`);
}
console.log(out.join("\n"));
