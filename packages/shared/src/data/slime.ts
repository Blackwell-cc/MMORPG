import {LOTUS_ID,LOTUS_OPEN,LOTUS_MOVES,LOTUS_COMBAT} from "./pollen-lotus.ts";
import {GEODE_ID,GEODE_OPEN,GEODE_MOVES,GEODE_COMBAT} from "./crystal-geode.ts";
import {COBRA_ID,COBRA_OPEN,COBRA_MOVES,COBRA_COMBAT} from "./amber-cobra.ts";
import {MARSHAL_ID,MARSHAL_OPEN,MARSHAL_MOVES,MARSHAL_COMBAT} from "./mill-marshal.ts";
import {BELL_ID,BELL_OPEN,BELL_MOVES,BELL_COMBAT} from "./bell-bison.ts";
import {BASTION_ID,BASTION_OPEN,BASTION_MOVES,BASTION_COMBAT} from "./bastion.ts";
import {RING_TYPES} from "./moon-storm.ts";
import { PLUM_TYPES } from "./plum-ridge-monsters.ts";
import {PINE_TYPES} from "./pine-monsters.ts";
import { QUEEN_OPEN } from "./west-access.ts";
import {PINE_NAME,PINE_OPEN,PINE_COMBAT,PINE_MOVES,PINE_ID} from "./twinpine.ts";
import {WASP_COMBAT,WASP_MOVES,WASP_ID,WASP_OPEN} from "./glasswing.ts";
import {DEW_OPEN,DEW_ID,DEW_NAME,DEW_COMBAT,DEW_MOVES} from "./dewdrop.ts";
import {BOAR_ID,BOAR_NAME,BOAR_COMBAT,BOAR_MOVES} from "./furnace-boar.ts";
import {QUEEN_ID,QUEEN_MOVES,QUEEN_NAME,QUEEN_COMBAT} from "./queen.ts";
import { WIND_TYPES } from "./windward-monsters.ts";
import {GUARDIAN_ID, GUARDIAN_NAME, GUARDIAN_COMBAT, GUARDIAN_MOVES} from "./guardian.ts";
import { OAK_ID, OAK_NAME, OAK_MOVES, OAK_COMBAT } from "./oakheart.ts";
import { POLLEN_TYPES } from "./pollen-monsters.generated.ts";
import { FOREST_TYPES,STAIRS_TYPES,TOWER_TYPES,CAMP_TYPES,MILL_TYPES,AMBER_TYPES } from "./forest-monsters.ts";
import { CRYSTAL_TYPES } from "./crystal-monsters.generated.ts";
// สไลม์ใบไม้ มอนชนิดเดียวของวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ค่าทุกตัวเป็น **ค่าทดลอง** ระยะเป็นพิกเซลในโลก เวลาเป็นมิลลิวินาที
// อ้างอิง: sim.mjs ของ Codex (commit 825ab39) สไลม์เดินเข้าหา 67 หน่วยต่อวินาที เตือน 0.6 วินาที ทุบ 8 ดาเมจ
//          ฉากศึกษาท่าทุบของ Codex (codex/slime-slam-visual) วงเตือนรัศมี 116
// หัวหน้ากำหนดเวลาเตือนท่าทุบไว้ราว 800 มิลลิวินาที (เกณฑ์ข้อ 8)
// ภาพที่เจ้าของอนุมัติ docs/34-starter-slime-visual.md: สไลม์ช่วงต้นเข้าประชิดแล้วชนตัวสั้น ๆ เป็นท่าปกติ
// ท่าทุบมีวงเตือนเก็บไว้เป็นท่าทดสอบของวง 1 (เกณฑ์ 8) แยกจากท่าปกติ: ชน ชน ทุบ วนไป

import { levelBreak, type MonsterShieldDef } from "../rules/monster-shield.ts";
import type { MoveDef } from "./moves.ts";
import { PLAYER } from "./player.ts";
import { MEADOW_DROPS, YOUNGLEAF_TYPES } from "./youngleaf.ts";

/** รัศมีตัวสไลม์ใบไม้ */
const SLIME_BODY_RADIUS = 22;

/**
 * ท่าชน: ท่าปกติของสไลม์ช่วงต้น ย่อตัวแล้วเบียดใส่ผู้เล่นที่กำลังไล่ ไม่มีวงเตือน
 * เวลาตามภาพ previews/warrior-wide-sweep/starter-slime.mjs: ย่อตัว 210 (1.45→1.66) พุ่ง 120 (→1.78) ถอยกลับ 440 (→2.22)
 * ตัดสินตอนพุ่งถึง (330): ผู้เล่นคนนั้นยังอยู่ในระยะจึงโดน ถอยออกทันแล้วไม่โดน
 */
export const SLIME_BUMP: MoveDef = {
  moveId: "slime.bump", name: "ชน", actor: "monster", targeting: "lock", telegraphed: false,
  /** 210 + 120 + 440 ตามภาพ · docs/34 */
  durationMs: 770,
  /** เริ่มท่าแล้วรอเท่านี้จึงโจมตีครั้งถัดไปได้ · ทดลอง */
  cooldownMs: 1600,
  beats: [
    {
      /** เริ่มพุ่ง 210 ชนถึง 330 ตามภาพ · docs/34 */
      swingAtMs: 210, atMs: 330,
      /** ดาเมจ ดันถอย ภาพค้าง · ทดลอง (เซิร์ฟเวอร์ยังไม่ดันตัวผู้เล่น ค่าดันถอยใช้ฝั่งภาพ) */
      damage: 6, push: 10, hitStopMs: 40,
      /** ตัวชนตัว (22 + 16) เผื่ออีก 24 · ทดลอง */
      reach: SLIME_BODY_RADIUS + PLAYER.bodyRadius + 24,
      /** ระยะพุ่งตัวในภาพ (near → landing 34 หน่วย) ฝั่งภาพเท่านั้น เซิร์ฟเวอร์ไม่ขยับตัวมอน */
      lunge: 34,
    },
  ],
};

/** ท่าทุบ: ประกาศวงเตือนรอบตัวสไลม์ ครบเวลาแล้วผู้เล่นที่ยังอยู่ในวงจึงโดน (ท่าทดสอบเกณฑ์ 8 ไม่เปลี่ยน) */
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
  /** โอกาสในตารางของ Codex 0 ถึง 1 ก่อนลดอัตรา · โอกาสจริงต่อการล้ม 1 ตัว = rules/combat.ts dropOdds (G6.109) */
  chance: number;
  /** G7.73 final probability after the one-drop priority rule, before the G6.109 rate. Screens use dropOdds. */
  winnerChance?: number;
  /** Explicit one-draw table. Rates are final probabilities, with any remainder being no drop. */
  // (G7.193) spare = drawn only when no other row won, so the other rows keep their odds. Its rate is final too.
  selection?: "exclusive" | "spare";
  /** (G6.46) ไม่ใช้แล้ว: มอน 1 ตัวดรอป 1 ชิ้นเสมอ (rules/combat.ts rollDrops) · เก็บไว้ตามตารางของ Codex */
  min: number;
  max: number;
  /** (G7.21) กลุ่มของตามตาราง Codex: material herb trade collectible treasure equipment mapRare · (G6.109) ใช้เลือกอัตราดรอป data/drop-rate.ts */
  pool?: string;
}

/**
 * (G6.3 แชมป์ 15 ธ.ค.) การขยับตัวระหว่างท่า เซิร์ฟเวอร์ขยับตัวมอนจริง (หยุดที่ของกีดขวาง) · ฝั่งภาพเห็นจากตำแหน่งในสถานะ
 * - hop-back: ระหว่างง้างถอยหลัง distance แล้วกระโดดกลับถึงจุดเดิมตอนจังหวะโดน (กระต่าย)
 * - charge: หลังจังหวะโดน พุ่งตรงตามทิศที่ล็อกตอนง้าง distance ภายใน ms (ด้วง)
 */
export type MonsterMotion = { kind: "hop-back"; distance: number } | { kind: "charge"; distance: number; ms: number };

/** ท่า 1 ช่องในวงท่าโจมตีของมอน */
export interface MonsterAttackStep {
  move: MoveDef;
  /** เป้า (จุดศูนย์กลางถึงจุดศูนย์กลาง) เข้ามาใกล้เท่านี้แล้วจึงเริ่มท่านี้ */
  triggerRange: number;
  /** (G6.3) การขยับตัวระหว่างท่า · ไม่มี = ยืนนิ่งจนจบท่า */
  motion?: MonsterMotion;
}

/** ชนต้องเข้าใกล้กว่าระยะชน (62) จะได้โดนถ้าผู้เล่นยืนนิ่ง · ทดลอง */
const BUMP_STEP: MonsterAttackStep = { move: SLIME_BUMP, triggerRange: 54 };
/** ทุบเริ่มได้ไกลกว่าเพราะวงเตือนกว้าง 100 (ค่าเดิมของท่าทุบ) · ทดลอง */
const SLAM_STEP: MonsterAttackStep = { move: SLIME_SLAM, triggerRange: 80 };

export interface MonsterTypeDef {
  followup?: MonsterAttackStep;
  boss?: boolean;
  typeId: string;
  name: string;
  /** (G6.3) เลเวลมอน (ค่าทดลองจาก data/Monster/<key>.json) · ไม่มี = ไม่แสดง */
  level?: number;
  /** Codex affinity for display only. No damage multipliers. */
  element?: "normal" | "plant" | "wind" | "water" | "earth" | "fire";
  /** (G6.3) รหัสในสมุดมอนของ Codex (ชื่อไฟล์ data/Monster/<key>.json) */
  codexKey?: string;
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
  /**
   * ท่าโจมตีเรียงตามลำดับ วนกลับต้นเมื่อครบ นับใหม่ทุกครั้งที่เกิดใหม่
   * สไลม์ใบไม้: ชน ชน ทุบ คือท่าที่ 3 ทุกครั้งเป็นท่าทุบมีวงเตือน
   */
  attackCycle: readonly MonsterAttackStep[];
  /** ตายแล้วเกิดใหม่ที่จุดเดิมหลังเวลานี้ */
  respawnMs: number;
  drops: readonly DropChance[];
  /**
   * (G6.10) โล่ BREAK สตัน และโบนัสระหว่างสตัน · ไม่มี = ไม่มีโล่ (หัก HP ตรงแบบเดิม)
   * ห้องใช้เมื่อเปิดสวิตช์ monsterBreak ของห้องเท่านั้น (ดู packages/server/src/rooms/config.ts)
   */
  shield?: MonsterShieldDef;
  /** Preserve authored skill CC separately from the level-based break window. */
  skillStunMs?: number;
  /**
   * (G6.100) ตัวเดี่ยวหรือคู่ระหว่างฝูง (field-loose-data.ts): เกิดใหม่ทีละตัว ไม่รอทั้งฝูง · (G6.102) เข้าตีก่อนเหมือนตัวอื่น · (G6.162) เรียกเพื่อนและไปช่วยเหมือนตัวในฝูง
   * ไม่ตั้ง = มอนทั่วไป (ในฝูงหรือแมพที่ไม่มีกติกาฝูง)
   */
  loose?: true;
}

// Apply after selecting a level (including same-type meadow variants).
export function withLevelBreak(def: MonsterTypeDef): MonsterTypeDef {
  if (!def.shield) return def;
  const { stunMs, bonusPct } = levelBreak(def.level);
  if (def.skillStunMs !== undefined && def.shield.stunMs === stunMs && def.shield.bonusPct === bonusPct) return def;
  return { ...def, skillStunMs: def.skillStunMs ?? def.shield.stunMs, shield: { ...def.shield, stunMs, bonusPct } };
}

export const SLIME_LEAF: MonsterTypeDef = {
  typeId: "slime.leaf",
  name: "สไลม์ใบไม้",
  level: 1,
  codexKey: "leaf-slime",
  element: "water",
  maxHp: 120,
  bodyRadius: SLIME_BODY_RADIUS,
  exp: 12,
  wanderSpeed: 40,
  wanderRadius: 160,
  idleMinMs: 1200,
  idleMaxMs: 3200,
  chaseSpeed: 72,
  aggroRadius: 0,
  loseInterestDistance: 520,
  leashRadius: 600,
  /** ท่าปกติคือชน ทุกท่าที่ 3 เป็นท่าทุบ · ทดลอง */
  attackCycle: [BUMP_STEP, BUMP_STEP, SLAM_STEP],
  respawnMs: 8000,
  /**
   * เจ้าของสั่ง 13 ธ.ค.: มอนไม่ดรอปเงิน เงินได้จากขายของที่ดรอป (ร้านรับซื้อของทีม ข) · ชนิดของเหรียญยังอยู่ใน items.ts (ร้านจ่ายเป็นเหรียญ)
   * เดิมมีเหรียญ โอกาส 0.6 ครั้งละ 2–6 · ถอดออก 13 ธ.ค. (ลูกทีม ก) ไม่เปลี่ยนแถวเยลลี่
   * (G7.21 แชมป์ 15 ธ.ค.) ใช้ตาราง 7 แถวของ Codex (meadow-01.md) แถวเยลลี่เท่าเดิม · **ค่าทดลอง ยังไม่อนุมัติ**
   */
  drops: MEADOW_DROPS["leaf-slime"]!,
  /**
   * (G6.10) ค่าทดลอง ยังไม่อนุมัติ · จาก data/Monster/leaf-slime.json design.combat.shield (Codex G6.9)
   * กลไกเจ้าของยืนยัน 15 ธ.ค. 2026 · ตัวเลขรอตรวจ: Warrior Lv.1 ตีปกติ 18 + 24 = 42 โล่แตกพอดีฮิตที่ 2
   */
  shield: { max: 42, stunMs: 1150, bonusPct: 35 },
};

export const OAK_ATTACKS = OAK_MOVES.map((m): MoveDef => ({
  moveId: "oak."+m.id, actor:"monster", name:m.name, targeting:m.shape, telegraphed:true,
  durationMs:m.windupMs+m.recoveryMs+(m.id==="tidal-roll"?OAK_COMBAT.dashMs:0), cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs, damage:m.damage, reach:"reach" in m?m.reach:m.radius, push:0, hitStopMs:65, lunge:0}],
}));
export const OAK_BOSS: MonsterTypeDef = {
  ...SLIME_LEAF, typeId:OAK_ID, codexKey:OAK_ID, name:OAK_NAME, boss:true, level:12,
  maxHp:OAK_COMBAT.maxHp, bodyRadius:48, exp:2400, chaseSpeed:OAK_COMBAT.chaseSpeed, leashRadius:800,
  shield:{max:OAK_COMBAT.maxShield,stunMs:4000,bonusPct:35}, attackCycle:[], drops:[],
};
export const GUARDIAN_ATTACKS = GUARDIAN_MOVES.map((m):MoveDef=>({
  moveId:"guardian."+m.id, actor:"monster", name:m.name,
  targeting:m.shape==="rect"||m.shape==="cone"?m.shape:"circle", telegraphed:true,
  durationMs:m.windupMs+m.recoveryMs,cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:"reach" in m?m.reach:"outerRadius" in m?m.outerRadius:m.radius,push:0,hitStopMs:65,lunge:0}],
}));
export const GUARDIAN_BOSS:MonsterTypeDef={
  ...OAK_BOSS, typeId:GUARDIAN_ID, codexKey:GUARDIAN_ID, name:GUARDIAN_NAME, element:"plant",level:17,
  maxHp:GUARDIAN_COMBAT.maxHp,bodyRadius:60,exp:4200,chaseSpeed:GUARDIAN_COMBAT.chaseSpeed,shield:{max:GUARDIAN_COMBAT.maxShield,stunMs:4000,bonusPct:40}
};
export const QUEEN_ATTACKS = QUEEN_MOVES.map((m):MoveDef=>({
  moveId:"queen."+m.id,actor:"monster",name:m.name,telegraphed:true,
  targeting:m.shape==="cone"?"cone":m.shape==="dash"?"rect":"circle",
  durationMs:m.windupMs+m.recoveryMs+("dashMs" in m?m.dashMs:0),cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:"reach" in m?m.reach:"length" in m?m.length:"outerRadius" in m?m.outerRadius:m.radius,push:0,hitStopMs:65,lunge:0}],
}));
export const QUEEN_BOSS:MonsterTypeDef={
  ...OAK_BOSS,typeId:QUEEN_ID,codexKey:QUEEN_ID,name:QUEEN_NAME,element:"fire",level:22,
  maxHp:QUEEN_COMBAT.maxHp,bodyRadius:QUEEN_COMBAT.bodyRadius,exp:QUEEN_COMBAT.baseExp,
  chaseSpeed:QUEEN_COMBAT.moveSpeed,shield:QUEEN_COMBAT.shield,
};
export const BOAR_BOSS:MonsterTypeDef={
  ...OAK_BOSS,typeId:BOAR_ID,codexKey:BOAR_ID,name:BOAR_NAME,element:"fire",level:BOAR_COMBAT.level,
  maxHp:BOAR_COMBAT.maxHp,bodyRadius:BOAR_COMBAT.bodyRadius,exp:BOAR_COMBAT.baseExp,chaseSpeed:BOAR_COMBAT.chaseSpeed,
  shield:{max:BOAR_COMBAT.maxShield,stunMs:4000,bonusPct:40},
};
export const BOAR_ATTACKS=BOAR_MOVES.map((m):MoveDef=>({
  moveId:"boar."+m.id,actor:"monster",name:m.name,telegraphed:true,
  targeting:m.shape==="rect"||m.shape==="cone"?m.shape:"circle",
  durationMs:m.windupMs+m.recoveryMs+(m.shape==="rect"?BOAR_COMBAT.dashMs+BOAR_COMBAT.afterburnMs:0),
  cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:"reach" in m?m.reach:"outerRadius" in m?m.outerRadius:m.radius,push:0,hitStopMs:65,lunge:0}],
}));
export const DEW_BOSS:MonsterTypeDef={
  ...OAK_BOSS,typeId:DEW_ID,codexKey:DEW_ID,name:DEW_NAME,element:"water",level:DEW_COMBAT.level,
  maxHp:DEW_COMBAT.maxHp,bodyRadius:40,exp:420,chaseSpeed:DEW_COMBAT.chaseSpeed,leashRadius:480,
  shield:{max:DEW_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const DEW_ATTACKS=DEW_MOVES.map((m):MoveDef=>({
  moveId:"dew."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs+(m.shape==="rect"?DEW_COMBAT.dashMs:0),
  cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:"reach" in m?m.reach:m.radius,push:0,hitStopMs:65,lunge:0}],
}));
export const PINE_BOSS:MonsterTypeDef={
  ...DEW_BOSS,typeId:PINE_ID,codexKey:PINE_ID,name:PINE_NAME,element:"fire",level:PINE_COMBAT.level,
  maxHp:PINE_COMBAT.maxHp,bodyRadius:46,exp:1160,chaseSpeed:PINE_COMBAT.chaseSpeed,leashRadius:560,
  shield:{max:PINE_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const PINE_ATTACKS=PINE_MOVES.map((m):MoveDef=>({
  moveId:"twinpine."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs,cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:m.reach,push:0,hitStopMs:70,lunge:0}],
}));
export const LOTUS_BOSS:MonsterTypeDef={
  ...DEW_BOSS,typeId:LOTUS_ID,codexKey:LOTUS_ID,name:"คางคกเขี้ยวบัวหลวง",element:"water",level:LOTUS_COMBAT.level,
  maxHp:LOTUS_COMBAT.maxHp,bodyRadius:56,exp:940,chaseSpeed:LOTUS_COMBAT.chaseSpeed,leashRadius:LOTUS_COMBAT.leash,
  shield:{max:LOTUS_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const LOTUS_ATTACKS=LOTUS_MOVES.map((m):MoveDef=>({
  moveId:"lotus."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs+(m.id==="jets"?m.travelMs:0),cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:m.reach,push:0,hitStopMs:75,lunge:0}],
}));
export const GEODE_BOSS:MonsterTypeDef={
  ...DEW_BOSS,typeId:GEODE_ID,codexKey:GEODE_ID,name:"ปูยักษ์ก้ามจีโอด",element:"earth",level:GEODE_COMBAT.level,
  maxHp:GEODE_COMBAT.maxHp,bodyRadius:56,exp:1360,chaseSpeed:GEODE_COMBAT.chaseSpeed,leashRadius:GEODE_COMBAT.leash,
  shield:{max:GEODE_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const GEODE_ATTACKS=GEODE_MOVES.map((m):MoveDef=>({
  moveId:"geode."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs+(m.id==="ridges"?m.travelMs:0),cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:m.reach,push:0,hitStopMs:75,lunge:0}],
}));
export const COBRA_BOSS:MonsterTypeDef={
  ...DEW_BOSS,typeId:COBRA_ID,codexKey:COBRA_ID,name:"พญางูเห่ารากชาด",element:"plant",level:COBRA_COMBAT.level,
  maxHp:COBRA_COMBAT.maxHp,bodyRadius:56,exp:3620,chaseSpeed:COBRA_COMBAT.chaseSpeed,leashRadius:COBRA_COMBAT.leash,
  shield:{max:COBRA_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const COBRA_ATTACKS=COBRA_MOVES.map((m):MoveDef=>({
  moveId:"cobra."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs+(m.id==="roots"?m.travelMs:0),cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:m.reach,push:0,hitStopMs:75,lunge:0}],
}));
export const MARSHAL_BOSS:MonsterTypeDef={
  ...DEW_BOSS,typeId:MARSHAL_ID,codexKey:MARSHAL_ID,name:"ขุนพลกังหันหมัดโม่",element:"wind",level:MARSHAL_COMBAT.level,
  maxHp:MARSHAL_COMBAT.maxHp,bodyRadius:56,exp:2960,chaseSpeed:MARSHAL_COMBAT.chaseSpeed,leashRadius:MARSHAL_COMBAT.leash,
  shield:{max:MARSHAL_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const MARSHAL_ATTACKS=MARSHAL_MOVES.map((m):MoveDef=>({
  moveId:"marshal."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs+(m.shape==="circle"?m.travelMs:0),cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:m.reach,push:0,hitStopMs:75,lunge:0}],
}));
export const BELL_BOSS:MonsterTypeDef={
  ...DEW_BOSS,typeId:BELL_ID,codexKey:BELL_ID,name:"กระทิงระฆังผาแดง",element:"earth",level:BELL_COMBAT.level,
  maxHp:BELL_COMBAT.maxHp,bodyRadius:61,exp:2250,chaseSpeed:BELL_COMBAT.chaseSpeed,leashRadius:BELL_COMBAT.leash,
  shield:{max:BELL_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const BELL_ATTACKS=BELL_MOVES.map((m):MoveDef=>({
  moveId:"bell."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs,cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:m.reach,push:0,hitStopMs:75,lunge:0}],
}));
export const BASTION_BOSS:MonsterTypeDef={
  ...DEW_BOSS,typeId:BASTION_ID,codexKey:BASTION_ID,name:"ตุ่นป้อมปราการ",element:"earth",level:BASTION_COMBAT.level,
  maxHp:BASTION_COMBAT.maxHp,bodyRadius:54,exp:1560,chaseSpeed:BASTION_COMBAT.chaseSpeed,leashRadius:BASTION_COMBAT.leash,
  shield:{max:BASTION_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const BASTION_ATTACKS=BASTION_MOVES.map((m):MoveDef=>({
  moveId:"bastion."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs,cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:m.reach,push:0,hitStopMs:75,lunge:0}],
}));
export const WASP_BOSS:MonsterTypeDef={
  ...DEW_BOSS,typeId:WASP_ID,codexKey:WASP_ID,name:"แตนหอกปีกแก้ว",element:"wind",
  level:WASP_COMBAT.level,maxHp:WASP_COMBAT.maxHp,bodyRadius:38,exp:780,
  chaseSpeed:WASP_COMBAT.chaseSpeed,leashRadius:530,
  shield:{max:WASP_COMBAT.maxShield,stunMs:3000,bonusPct:30},
};
export const WASP_ATTACKS=WASP_MOVES.map((m):MoveDef=>({
  moveId:"glasswing."+m.id,actor:"monster",name:m.name,telegraphed:true,targeting:m.shape,
  durationMs:m.windupMs+m.recoveryMs+(m.id==="lance"||m.id==="return"?WASP_COMBAT.dashMs:0),
  cooldownMs:m.cooldownMs,
  beats:[{atMs:m.windupMs,damage:m.damage,reach:m.reach,push:0,hitStopMs:65,lunge:0}],
}));
const authoredTypes: Readonly<Record<string, MonsterTypeDef>> = {
  ...(LOTUS_OPEN ? { [LOTUS_ID]: LOTUS_BOSS } : {}),
  ...(GEODE_OPEN ? { [GEODE_ID]: GEODE_BOSS } : {}),
  ...(COBRA_OPEN ? { [COBRA_ID]: COBRA_BOSS } : {}),
  ...(MARSHAL_OPEN ? { [MARSHAL_ID]: MARSHAL_BOSS } : {}),
  ...(BELL_OPEN ? { [BELL_ID]: BELL_BOSS } : {}),
  ...(BASTION_OPEN ? { [BASTION_ID]: BASTION_BOSS } : {}),
  ...(PINE_OPEN ? { [PINE_ID]: PINE_BOSS } : {}),
  ...(WASP_OPEN ? { [WASP_ID]: WASP_BOSS } : {}),
  ...(DEW_OPEN ? { [DEW_ID]: DEW_BOSS } : {}),
  [BOAR_ID]: BOAR_BOSS,
  ...(QUEEN_OPEN ? { [QUEEN_ID]: QUEEN_BOSS } : {}),
  [OAK_ID]: OAK_BOSS,
  [GUARDIAN_ID]: GUARDIAN_BOSS,
  [SLIME_LEAF.typeId]: SLIME_LEAF,
  // (G6.3 แชมป์ 15 ธ.ค.) มอนทุ่งใบอ่อน 5 ชนิด · data/youngleaf.ts
  ...Object.fromEntries([...YOUNGLEAF_TYPES,...FOREST_TYPES,...STAIRS_TYPES,...TOWER_TYPES,...CAMP_TYPES,...MILL_TYPES,...AMBER_TYPES,...CRYSTAL_TYPES,...POLLEN_TYPES,...WIND_TYPES,...RING_TYPES,...PINE_TYPES,...PLUM_TYPES].map((t) => [t.typeId, t])),
};

export const MONSTER_TYPES: Readonly<Record<string, MonsterTypeDef>> =
  Object.fromEntries(Object.entries(authoredTypes).map(([id, def]) => [id, withLevelBreak(def)]));

/** (G6.3) ชนิดมอนที่ห้องทุ่ง (meadow-01) วาง: สไลม์ FIELD_SLIME_COUNT ตัว + มอนทุ่งใบอ่อนชนิดละ 3 (YOUNGLEAF_SITES) */
export const FIELD_MONSTER_TYPE_IDS: readonly string[] = [SLIME_LEAF.typeId, ...YOUNGLEAF_TYPES.map((t) => t.typeId)];

/** จำนวนสไลม์ในแมพแรก · ทดลอง (เกณฑ์ข้อ 9 วัดที่มอน 10 ตัว) */
export const FIELD_SLIME_COUNT = 9;
