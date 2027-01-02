import { equipmentOf } from "./equipment.ts";
import { ITEM } from "./items.ts";
import { BONUS_KEYS, gearBonusTotals, gearBonusOf, type Bonus, type BonusTotals } from "./training.ts";
import {classTrainingBlade,level10ForgeMaterials,type ForgeMaterialNeed} from "./forge-materials.ts";

// G8.10 Trial tuning: index is the CURRENT level. The server alone rolls and spends.
// [success %, fee, shell shards, spores] · see tools/bron-forge-balance.mts
const steps = [
  [100, 50, 1, 0], [100, 80, 1, 0], [95, 120, 2, 0], [90, 200, 3, 1],
  [85, 350, 4, 1], [45, 550, 6, 1], [40, 900, 8, 2], [35, 1500, 10, 2],
  [30, 2400, 12, 3], [15, 4000, 15, 3],
] as const;
export const FORGE_MAX = steps.length;

export function forgeStep(level: number,itemTypeId?:string) {
  const step = steps[level];
  if (!Number.isInteger(level) || !step) return;
  const [chance, coins, rock, dust] = step;
  return {
    chance, coins, target: level + 1, failure: level >= 6 ? level - 1 : level,
    materials: level10ForgeMaterials(itemTypeId?(classTrainingBlade(itemTypeId)?10:equipmentOf(itemTypeId)?.minLevel):undefined,level,rock)
      ?? ([{ id: ITEM.shellShard, qty: rock }, { id: ITEM.spores, qty: dust }].filter(m => m.qty > 0) as ForgeMaterialNeed[]),
  };
}

export function forgeStat(id: string) {
  const def = equipmentOf(id);
  if (!def || def.slot.startsWith("fashion-")) return;
  // (G7.214) scythe and lantern are the magic pair of Soul Binder, like the staff and the book
  const stat = def.hand === "staff" || def.hand === "spellbook" || def.hand === "scythe" || def.hand === "lantern" ? "matk"
    : def.hand === "bow" || def.hand === "sword" || def.hand === "dagger" ? "atk" : "def"; // มีดมือรองเพิ่ม DEF ตามค่าฐานของมัน (G7.140)
  const label = { atk: "พลังโจมตีกายภาพ", matk: "พลังโจมตีเวท", def: "พลังป้องกัน" }[stat];
  return { stat, label, base: gearBonusOf(id)?.[stat] ?? 0, weapon: stat !== "def" } as const;
}

/** (G8.35) ตีบวกเพิ่มค่าต่อขั้นนี้ในสถิติของชิ้น (forgeStat) · โบนัสพิเศษ +10 ยังเป็นข้อเสนอ ไม่อยู่ที่นี่ */
export const FORGE_STEP_BONUS = 1;

/** (G8.35) ค่าที่ได้จากระดับตีบวกของชิ้นหนึ่ง · ระดับไม่ถูกต้องหรือ 0 = ไม่มี */
export function forgeBonusOf(id: string, level: number | undefined): Bonus | undefined {
  if (!level || !Number.isInteger(level) || level < 1 || level > FORGE_MAX) return;
  const stat = forgeStat(id);
  return stat ? { [stat.stat]: level * FORGE_STEP_BONUS } : undefined;
}

/** (G8.35) ข้อความในกระเป๋า เช่น "ตีบวกเพิ่มพลังโจมตีกายภาพ +6" */
export function forgeBonusLine(id: string, level: number | undefined): string | undefined {
  const bonus = forgeBonusOf(id, level), stat = forgeStat(id);
  return bonus && stat ? "ตีบวกเพิ่ม" + stat.label + " +" + bonus[stat.stat] : undefined;
}

/**
 * (G8.35) ผลรวมเดียวของค่าจากอุปกรณ์ที่สวมและใช้ได้: ค่าของชิ้น (gearBonusOf) + ค่าตีบวก
 * เซิร์ฟเวอร์ (rooms/gear.ts syncGearBonus) และหน้าตัวละคร (rules/gear-stats.ts activeGearTotals) ใช้ทางนี้
 */
export function wornBonusTotals(worn: Iterable<{ itemTypeId: string; forgeLevel?: number }>): BonusTotals {
  const list = [...worn];
  const t = gearBonusTotals(list.map(w => w.itemTypeId));
  for (const w of list) {
    const b = forgeBonusOf(w.itemTypeId, w.forgeLevel);
    if (b) for (const k of BONUS_KEYS) t[k] += b[k] ?? 0;
  }
  return t;
}

export interface ForgeMessage {
  requestId: string;
  stackId: string;
  level: number;
  npcId: "smith";
}
export type ForgeFailure = "not-shop" | "too-far" | "invalid" | "locked" | "changed" | "max" | "coins" | "materials";
export type ForgeDecision = { requestId: string } & (
  | { ok: false; reason: ForgeFailure }
  | { ok: true; stackId: string; itemTypeId: string; before: number; after: number; success: boolean }
);
export type ForgeResult = ForgeDecision & { inventory: import("../protocol.ts").InventorySnapshot };
export interface ForgeLedger {
  commitForge(playerId: string, msg: ForgeMessage): Promise<ForgeDecision>;
  reviewForgeTutorial?(playerId:string):Promise<boolean>;
}
