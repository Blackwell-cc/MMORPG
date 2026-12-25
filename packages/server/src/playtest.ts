// (G18.10 แชมป์ 15 ธ.ค. 2026) โหมดทดลองเล่นในเครื่องเจ้าของ · เปิดด้วย npm run playtest (ตั้ง UPCLASS_PLAYTEST=1)
// โหมดปกติ (npm run dev) ไม่เปลี่ยน · เซฟแยกไฟล์ packages/server/data/playtest.sqlite (ไม่แตะ upclass.sqlite)
//
// ตัวละครใหม่ในโหมดนี้ได้ของตั้งต้นครั้งเดียวต่อตัว (รหัสรายการไม่ซ้ำ เปิดเกมใหม่ไม่ได้ซ้ำ):
// - Job Lv สูงสุดของอาชีพ (แต้มสกิลพอเรียนสกิลกดใช้ใหม่ 5 ท่าระดับ 1)
// - ยา เหรียญ และชุดนักเดินทาง Lv.1 ตาม PLAYTEST_START · ใช้ตารางบันทึกเดิม (applyKillReward / commitPickup) ไม่เปลี่ยนฐานข้อมูล
// **ตัวเลขทั้งหมดเป็นค่าทดลอง ยังไม่อนุมัติ**
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { PlayerProgress } from "@upclass/shared";
import { GROWTH, SKILLS } from "@upclass/shared/data/growth.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { itemStackCap } from "./loot/loot-service.ts";
import { BAG_MAX_STACKS } from "./loot/rules.ts";
import type { DurableServices } from "./persistence/durable-services.ts";

/** ไฟล์เซฟของโหมดทดลอง (*.sqlite อยู่ใน .gitignore) */
export const PLAYTEST_SAVE_FILE = fileURLToPath(new URL("../data/playtest.sqlite", import.meta.url));

/** สกิลกดใช้ที่โหมดทดลองต้องเรียนได้ครบ (หัวหน้ากำหนด 15 ธ.ค.: แทง กระแทกโล่ ผ่าหนัก ตั้งโล่ คำราม) */
export const PLAYTEST_SKILLS = ["warrior.thrust", "warrior.bash", "warrior.cleave", "warrior.guard", "warrior.rally"] as const;

/** ของตั้งต้นตัวละครใหม่ในโหมดทดลอง · ค่าทดลอง */
export const PLAYTEST_START = {
  /** Job Lv ที่ให้ (สูงสุดของฮันเตอร์ฝึกหัด) */
  jobLevel: GROWTH.job.maxLevel as number,
  items: [
    { itemTypeId: ITEM.hpPotionS, qty: 20 },
    { itemTypeId: ITEM.hpPotionM, qty: 10 },
    { itemTypeId: ITEM.mpPotionM, qty: 10 },
    { itemTypeId: ITEM.coin, qty: 1000 },
    // (G16.48 แชมป์ 20 ธ.ค.) ชุดนักเดินทาง Lv.1 ไว้ลองสวมถอด (เสียง e4) ทันที ไม่ต้องรอดรอป
    { itemTypeId: ITEM.travelerSword, qty: 1 },
    { itemTypeId: ITEM.travelerShield, qty: 1 },
    { itemTypeId: ITEM.travelerOutfit, qty: 1 },
    { itemTypeId: ITEM.travelerPants, qty: 1 },
  ],
} as const;

let on = false;

/** โหมดทดลองเปิดอยู่ไหม (อ่านจาก UPCLASS_PLAYTEST ตอนเปิดเซิร์ฟเวอร์ · ทดสอบตั้งเองได้) */
export function playtestOn(): boolean {
  return on;
}

/** ตั้งโหมด · คืนค่าเดิม (ทดสอบใช้คืนสภาพ) */
export function setPlaytest(value: boolean): boolean {
  const before = on;
  on = value;
  return before;
}

/** UPCLASS_PLAYTEST=1 (หรือ true) = เปิด */
export function playtestFromEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  const v = env.UPCLASS_PLAYTEST?.trim().toLowerCase();
  return v === "1" || v === "true";
}

/**
 * ไฟล์เซฟของโหมดทดลอง: UPCLASS_PLAYTEST_SAVE_FILE ถ้ามี ไม่งั้น playtest.sqlite
 * ไม่อ่าน UPCLASS_SAVE_FILE (ที่ตั้งไว้ให้เกมปกติ) · ห้ามเป็นไฟล์เดียวกับเซฟปกติหรือ UPCLASS_SAVE_FILE
 */
export function resolvePlaytestSaveFile(env: NodeJS.ProcessEnv = process.env, normal: string): string {
  const file = resolve(env.UPCLASS_PLAYTEST_SAVE_FILE?.trim() || PLAYTEST_SAVE_FILE);
  const normalSave = env.UPCLASS_SAVE_FILE?.trim();
  for (const other of [normal, normalSave]) {
    if (other && file.toLowerCase() === resolve(other).toLowerCase()) throw new Error(`โหมดทดลองห้ามใช้ไฟล์เซฟปกติ ${other}`);
  }
  return file;
}

/** แต้มสกิลที่ต้องใช้เพื่อให้ PLAYTEST_SKILLS ทุกท่าถึงระดับ 1 รวมเงื่อนไขก่อนหน้า (ตามตาราง SKILLS ปัจจุบัน) */
export function playtestSkillPointsNeeded(): number {
  const byId = new Map(SKILLS.map((s) => [s.id, s]));
  const want = new Map<string, number>();
  const need = (id: string, rank: number) => {
    const s = byId.get(id);
    if (!s) throw new Error(`ไม่มีสกิล ${id}`);
    if ((want.get(id) ?? s.startRank) >= rank) return;
    want.set(id, rank);
    if (s.needs) need(s.needs.skillId, s.needs.rank);
  };
  for (const id of PLAYTEST_SKILLS) need(id, 1);
  let points = 0;
  for (const [id, rank] of want) points += Math.max(0, rank - byId.get(id)!.startRank);
  return points;
}

/** Job EXP รวมจาก Job 1 ถึง Job level (ใช้ใส่ในรายการรางวัลให้ยอดตรงกัน) */
function jobExpTo(level: number): number {
  let total = 0;
  for (let l = 1; l < level; l++) total += GROWTH.job.expToNext[l - 1] ?? EXP_TO_NEXT[l - 1] ?? 0;
  return total;
}

/**
 * ให้ของตั้งต้นครั้งเดียวต่อตัวละคร · รหัสรายการคงที่ต่อผู้เล่น ฐานข้อมูลจำรหัสไว้ เรียกซ้ำ (เปิดเกมใหม่ เซิร์ฟเวอร์ใหม่) ไม่ได้ซ้ำ
 * Job: applyKillReward ค่าไม่ถอยหลัง (ตัวละครที่ Job สูงกว่าอยู่แล้วไม่ลด) · ของ: commitPickup (dropId ห้ามซ้ำ)
 */
export async function grantPlaytestStart(services: Pick<DurableServices, "save">, progress: PlayerProgress): Promise<void> {
  const { save } = services;
  const { playerId } = progress;
  const growth = await save.loadGrowth(playerId);
  const jobLevel = PLAYTEST_START.jobLevel;
  if (growth.jobLevel < jobLevel) {
    await save.applyKillReward({
      rewardId: `playtest-start:${playerId}:job`,
      playerId,
      expGained: 0,
      newLevel: progress.level,
      newExp: progress.exp,
      jobExpGained: Math.max(0, jobExpTo(jobLevel) - jobExpTo(growth.jobLevel) - growth.jobExp),
      newJobLevel: jobLevel,
      newJobExp: 0,
    });
  }
  for (const { itemTypeId, qty } of PLAYTEST_START.items) {
    const id = `playtest-start:${playerId}:${itemTypeId}`;
    await save.commitPickup(
      { requestId: id, playerId, dropId: id, itemTypeId, qty },
      { maxBagStacks: BAG_MAX_STACKS, maxStackQty: itemStackCap(itemTypeId), stackable: true, maxWeight: Infinity },
    );
  }
}

/**
 * ห่อบริการบันทึก: ทุกครั้งที่โหลดตัวละคร (เข้าห้องทุ่งหรือเมือง) ให้ของตั้งต้นก่อน (ครั้งแรกเท่านั้นที่มีผล)
 * ใช้ Proxy เพราะตัวบันทึก SQLite เป็นคลาสที่มีช่องส่วนตัว (#) เรียกเมธอดผ่านวัตถุอื่นไม่ได้
 */
export function withPlaytestStart<S extends DurableServices>(services: S): S {
  const save = services.save;
  const wrapped = new Proxy(save, {
    get(target, prop) {
      if (prop === "loadOrCreatePlayer") {
        return async (playerKey: string, name: string) => {
          const progress = await target.loadOrCreatePlayer(playerKey, name);
          await grantPlaytestStart({ save: target }, progress);
          return target.loadOrCreatePlayer(playerKey, name);
        };
      }
      const value = Reflect.get(target, prop, target) as unknown;
      return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(target) : value;
    },
  });
  return { ...services, save: wrapped };
}
