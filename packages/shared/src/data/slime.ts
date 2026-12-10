// สไลม์ใบไม้ มอนชนิดเดียวของวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ค่าทุกตัวเป็น **ค่าทดลอง** ระยะเป็นพิกเซลในโลก เวลาเป็นมิลลิวินาที
// อ้างอิง: sim.mjs ของ Codex (commit 825ab39) สไลม์เดินเข้าหา 67 หน่วยต่อวินาที เตือน 0.6 วินาที ทุบ 8 ดาเมจ
//          ฉากศึกษาท่าทุบของ Codex (codex/slime-slam-visual) วงเตือนรัศมี 116
// หัวหน้ากำหนดเวลาเตือนท่าทุบไว้ราว 800 มิลลิวินาที (เกณฑ์ข้อ 8)

import type { MoveDef } from "./moves.ts";
import { ITEM } from "./items.ts";

/** ท่าทุบ: ประกาศวงเตือนรอบตัวสไลม์ ครบเวลาแล้วผู้เล่นที่ยังอยู่ในวงจึงโดน */
export const SLIME_SLAM: MoveDef = {
  moveId: "slime.slam", name: "ทุบ", actor: "monster", targeting: "circle", telegraphed: true,
  /** เตือน 800 แล้วค้างท่าอีก 500 */
  durationMs: 1300,
  cooldownMs: 2200,
  radius: 100,
  beats: [{ atMs: 800, damage: 14, reach: 100, push: 0, hitStopMs: 40, lunge: 0 }],
};

export interface DropChance {
  itemTypeId: string;
  /** โอกาสดรอป 0 ถึง 1 */
  chance: number;
  min: number;
  max: number;
}

export interface MonsterTypeDef {
  typeId: string;
  name: string;
  maxHp: number;
  /** รัศมีตัว ใช้คิดระยะตีและระยะเก็บของ */
  bodyRadius: number;
  /** EXP ทั้งหมดต่อตัว แบ่งให้คนที่ตีตามสัดส่วนดาเมจ */
  exp: number;
  wanderSpeed: number;
  /** เดินเล่นไม่เกินระยะนี้จากจุดเกิด */
  wanderRadius: number;
  idleMinMs: number;
  idleMaxMs: number;
  chaseSpeed: number;
  /**
   * มอนเห็นผู้เล่นในระยะนี้แล้วไล่เอง · 0 = รอให้ถูกตีก่อน
   * เอกสาร 3.3: แมพช่วงต้น (เลเวล 10 ลงไป) มอนรอให้ถูกตีก่อน มือใหม่จะได้ไม่ถูกรุม
   */
  aggroRadius: number;
  /** เป้าไกลจากตัวมอนเกินนี้ เลิกไล่ */
  loseInterestDistance: number;
  /** มอนไกลจากจุดเกิดเกินนี้ เลิกไล่และกลับบ้าน */
  leashRadius: number;
  /** เป้าเข้ามาใกล้เท่านี้แล้วเริ่มท่าทุบ */
  attackTriggerRange: number;
  attack: MoveDef;
  /** ตายแล้วเกิดใหม่ที่จุดเดิมหลังเวลานี้ */
  respawnMs: number;
  drops: readonly DropChance[];
}

export const SLIME_LEAF: MonsterTypeDef = {
  typeId: "slime.leaf",
  name: "สไลม์ใบไม้",
  maxHp: 120,
  bodyRadius: 22,
  exp: 12,
  wanderSpeed: 40,
  wanderRadius: 160,
  idleMinMs: 1200,
  idleMaxMs: 3200,
  chaseSpeed: 72,
  aggroRadius: 0,
  loseInterestDistance: 520,
  leashRadius: 600,
  attackTriggerRange: 80,
  attack: SLIME_SLAM,
  respawnMs: 8000,
  drops: [
    { itemTypeId: ITEM.slimeJelly, chance: 0.8, min: 1, max: 2 },
    { itemTypeId: ITEM.coin, chance: 0.6, min: 2, max: 6 },
  ],
};

export const MONSTER_TYPES: Readonly<Record<string, MonsterTypeDef>> = {
  [SLIME_LEAF.typeId]: SLIME_LEAF,
};

/** จำนวนสไลม์ในแมพแรก · ทดลอง (เกณฑ์ข้อ 9 วัดที่มอน 10 ตัว) */
export const FIELD_SLIME_COUNT = 9;
