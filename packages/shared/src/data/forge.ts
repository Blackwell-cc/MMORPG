import { equipmentOf } from "./equipment.ts";
import { ITEM } from "./items.ts";
import { trainingOf } from "./training.ts";

// G8.10 Trial tuning: index is the CURRENT level. The server alone rolls and spends.
// [success %, fee, shell shards, spores] · see tools/bron-forge-balance.mts
const steps = [
  [100, 50, 1, 0], [100, 80, 1, 0], [95, 120, 2, 0], [90, 200, 3, 1],
  [85, 350, 4, 1], [45, 550, 6, 1], [40, 900, 8, 2], [35, 1500, 10, 2],
  [30, 2400, 12, 3], [15, 4000, 15, 3],
] as const;
export const FORGE_MAX = steps.length;

export function forgeStep(level: number) {
  const step = steps[level];
  if (!Number.isInteger(level) || !step) return;
  const [chance, coins, rock, dust] = step;
  return {
    chance, coins, target: level + 1, failure: level >= 6 ? level - 1 : level,
    materials: [{ id: ITEM.shellShard, qty: rock }, { id: ITEM.spores, qty: dust }].filter(m => m.qty > 0),
  };
}

export function forgeStat(id: string) {
  const def = equipmentOf(id);
  if (!def) return;
  const stat = def.hand === "staff" || def.hand === "spellbook" ? "matk"
    : def.hand === "bow" || def.hand === "sword" ? "atk" : "def";
  const label = { atk: "พลังโจมตีกายภาพ", matk: "พลังโจมตีเวท", def: "พลังป้องกัน" }[stat];
  return { stat, label, base: trainingOf(id)?.[stat] ?? 0, weapon: stat !== "def" } as const;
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
}
