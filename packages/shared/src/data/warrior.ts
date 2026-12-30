// ตารางท่า Warrior ของวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ย้ายตัวเลขจากตัวอย่างออฟไลน์ของ Codex ที่ commit 825ab39 (ห้ามแก้ไฟล์ใน previews/):
// - ตีปกติ 3 จังหวะ: previews/warrior-basic-combo/combat.mjs (ATTACKS, END = 0.93 วินาที)
//   ตัวอย่างเดิมกดครั้งเดียวได้ครบ 3 ฟัน ในเกมออนไลน์แยกเป็นคลิกละ 1 ฟัน และคลิกต่อเนื่องเป็นคอมโบ
//   แต่ละจังหวะเริ่ม 105 มิลลิวินาทีก่อนจังหวะโดน คลิกรัวจึงได้เวลาตรงกับตัวอย่างทุกจังหวะ:
//   โดนที่ 105, 330, 625 และจบที่ 930 มิลลิวินาที
// - สกิล 1 ดาบกวาด: ภาพที่เจ้าของอนุมัติ docs/21-warrior-wide-sweep.md และ previews/warrior-wide-sweep/sim.mjs
//   (ATTACK.sweep ใน codex/minimap-classic-v62 ที่ 233379a) เป็นการกวาดครั้งเดียว ไม่ใช่ 3 จังหวะแบบ warrior-motion เดิม
//   ใช้เฉพาะเวลาและรูปทรงจากภาพ ส่วนความแรงเป็นค่าทดลองของเรา เจ้าของสั่งว่าไม่คัดลอกตัวเลขความสมดุลจากเดโมอัตโนมัติ
// - ACTIONS.slash ใน sim.mjs (ฟันเดียว 20 ดาเมจ) ไม่ใช้ เพราะ combat.mjs เป็นตีปกติที่ทำทีหลัง
// ตัวอย่างของ Codex เป็นภาพด้านข้าง เกมจริงมองจากมุมสูง ระยะจึงวัดเป็นวงรอบตัว และสกิลกวาดเป็นพัด
// ค่าทุกตัวเป็น **ค่าทดลอง**

import { classCombo, warriorII } from "./warrior-ii.ts";
import type { MoveDef } from "./moves.ts";

/** ตีปกติ 3 จังหวะ คลิกละ 1 จังหวะ ล็อกมอนที่ใกล้เมาส์ที่สุดในระยะ */
export const WARRIOR_BASIC_COMBO: readonly MoveDef[] = warriorII ? classCombo(warriorII) : [
  {
    moveId: "warrior.basic", name: "ฟันขวาง", actor: "player", targeting: "lock", telegraphed: false,
    durationMs: 225, cooldownMs: 225,
    beats: [{ atMs: 105, swingAtMs: 75, damage: 18, reach: 165, push: 12, hitStopMs: 26, lunge: 13 }],
  },
  {
    moveId: "warrior.basic", name: "ตวัดขึ้น", actor: "player", targeting: "lock", telegraphed: false,
    durationMs: 295, cooldownMs: 295,
    beats: [{ atMs: 105, swingAtMs: 68, damage: 24, reach: 169, push: 17, hitStopMs: 32, lunge: 17 }],
  },
  {
    moveId: "warrior.basic", name: "ฟันลง", actor: "player", targeting: "lock", telegraphed: false,
    durationMs: 410, cooldownMs: 410,
    beats: [{ atMs: 105, swingAtMs: 62, damage: 36, reach: 194, push: 48, hitStopMs: 56, lunge: 33 }],
  },
];

/**
 * สกิล 1 ดาบกวาด: ง้างสั้น แล้วกวาดครั้งเดียวเป็นพัดกว้างไปทางเมาส์ โดนทุกตัวในพัดได้ตัวละ 1 ครั้งต่อการใช้ (ชื่อชั่วคราว)
 * เวลาและรูปทรงตามภาพที่อนุมัติ (docs/21-warrior-wide-sweep.md, sim.mjs ATTACK.sweep):
 *   ดาบเริ่มเคลื่อน 197 (activeFrom) โดน 258 (contact) รอยดาบจบ 359 (activeTo) จบท่า 583 (end) กว้าง 164 องศา
 * ความแรงเป็นค่าทดลองของเรา ไม่ใช่ตัวเลขเดโม (เดโมใช้ดาเมจ 44 ระยะ 326)
 * เดโมให้วงขยายออกจากตัวภายใน 84 มิลลิวินาทีหลังโดน เซิร์ฟเวอร์ตัดสินทั้งพัดทีเดียวที่ 258 ฝั่งภาพไล่แสงตามระยะเองได้
 */
export const WARRIOR_SKILL1: MoveDef = {
  moveId: "warrior.skill1", name: "ดาบกวาด", actor: "player", targeting: "cone", telegraphed: false,
  /** จบท่า 583 ตามภาพ (sim.mjs end .583) · docs/21 */
  durationMs: 583,
  /** คงค่าเดิม 1.28 วินาที · ทดลอง */
  cooldownMs: 1280,
  /** พัดกว้างทั้งหมด 164 องศา (ซ้ายขวาข้างละ 82) รูปทรงที่เจ้าของสั่ง · docs/21 */
  spread: (164 * Math.PI) / 180,
  beats: [
    {
      /** เวลาตามภาพ: ดาบเริ่มเคลื่อน 197 โดน 258 รอยดาบจบ 359 · docs/21 */
      swingAtMs: 197, atMs: 258, swingEndMs: 359,
      /** (G4.26 เจ้าของอนุมัติ 23 ธ.ค.) เดิม 74 ลดให้ใกล้ Archer และ Mage เมื่อมีมานาพอ */
      damage: 60,
      /** ระยะ 320 กว้างกว่าตีปกติ (165–194) ชัดเจน · ทดลอง (เดโมใช้ 326) */
      reach: 320,
      /** ดันถอย ภาพค้าง และพุ่งตัว ใช้ค่าของจังหวะปิดท้ายเดิม · ทดลอง */
      push: 76, hitStopMs: 66, lunge: 23,
    },
  ],
};

// ---------- (G5.13–G5.16 แชมป์ 15 ธ.ค. 2026) 5 สกิลรอบทดสอบของเจ้าของ · ค่าทดลอง ยังไม่อนุมัติ ทุกตัว ----------
// เวลา: previews/warrior-play-v103/manifest.json timesMs [เริ่ม, ง้าง, โดน/เริ่มผล, จบ]
// มานา คูลดาวน์ ความแรง: สมุดสกิล V53 previews/skills/rules.mjs (tuning) · มานาอยู่ใน growth.ts (SKILLS.mpCost)
// รูปพื้นที่: coord/visual-handoff-v100 (ทางพุ่ง 360 × 100) v101/v102b (โล่ วงรีผ่าหนัก) previews/warrior-play-v103/moves.mjs (วงรีคำราม)
// การตัดสินใจชั่วคราวของหัวหน้า (รอเจ้าของ): coord notes playtest-contract.md

/** ฐานคิดดาเมจสกิล: ดาบกวาด 60 = 120% ของ V53 · ดาเมจสกิล = round(60 × เปอร์เซ็นต์ / 120) */
export const WARRIOR_SKILL_DAMAGE_BASE = { damage: 60, pct: 120 } as const;

/**
 * เปอร์เซ็นต์ที่ระดับ 1 และเพิ่มต่อระดับ
 * (G4.38 แชมป์ ทีม H 28 ธ.ค. 2026) คิดใหม่: ท่าที่ลึกกว่าคุ้มกว่าท่าแรกของสายเมื่อระดับเท่ากัน ทั้งต่อมานาและต่อเวลาร่าย (มอน 3 ตัว)
 * ดาบกวาดแรงขึ้นทุกระดับแล้ว (เดิมคง 60 ทุกระดับ) · ระดับ 1 ต้องเป็น 120% = 60 เพราะฟันฉับของ Novice ใช้ท่านี้
 */
export const WARRIOR_SKILL_TUNING: Readonly<Record<string, { basePct: number; stepPct: number }>> = {
  "warrior.edge": { basePct: 30, stepPct: 5 },
  // ระดับ 1 คงที่ 120% เพราะฟันฉับของ Novice ใช้ท่านี้
  "warrior.skill1": { basePct: 120, stepPct: 6 },
  "warrior.storm": { basePct: 79, stepPct: 7 },
  "warrior.quake": { basePct: 180, stepPct: 22 },
  "warrior.thrust": { basePct: 135, stepPct: 11 },
  "warrior.bash": { basePct: 100, stepPct: 12 },
  "warrior.cleave": { basePct: 266, stepPct: 25 },
};

/** ดาเมจพื้นฐานของสกิลที่ระดับ rank (ก่อนคูณเลเวลและคริติคอล) · ระดับต่ำกว่า 1 = 0 · สกิลที่ไม่มีในตาราง = ดาเมจในตารางท่า */
export function warriorSkillDamage(moveId: string, rank: number, fallback = 0): number {
  if (!(rank >= 1)) return 0;
  const t = WARRIOR_SKILL_TUNING[moveId];
  if (!t) return fallback;
  const pct = t.basePct + t.stepPct * (Math.floor(rank) - 1);
  return Math.round((WARRIOR_SKILL_DAMAGE_BASE.damage * pct) / WARRIOR_SKILL_DAMAGE_BASE.pct);
}

/**
 * (G5.16 V108 · เจ้าของขอ 16 ธ.ค. 2026) ตั้งโล่ = บัฟ DEF ของตัวเอง ตามระดับ · ค่าทดลอง ยังไม่อนุมัติ
 * ระดับ 1–5 ตามตาราง V108 · (G5.111 28 ธ.ค.) ระดับ 6–10 ดีขึ้นทุกระดับ (เดิมใช้ค่าระดับ 5 เป็นเลเวลเปล่า) DEF +2% และนานขึ้น 1 วินาทีต่อระดับ
 */
export const WARRIOR_GUARD_BUFF: readonly { defPct: number; durationMs: number }[] = [
  { defPct: 10, durationMs: 8000 },
  { defPct: 15, durationMs: 8000 },
  { defPct: 20, durationMs: 8000 },
  { defPct: 25, durationMs: 8000 },
  { defPct: 30, durationMs: 10000 },
  { defPct: 32, durationMs: 11000 },
  { defPct: 34, durationMs: 12000 },
  { defPct: 36, durationMs: 13000 },
  { defPct: 38, durationMs: 14000 },
  { defPct: 40, durationMs: 15000 },
];

/** บัฟตั้งโล่ที่ระดับ rank · ยังไม่เรียน = DEF +0 นาน 0 */
export function warriorGuardBuff(rank: number): { defPct: number; durationMs: number } {
  if (!(rank >= 1)) return { defPct: 0, durationMs: 0 };
  return WARRIOR_GUARD_BUFF[Math.min(WARRIOR_GUARD_BUFF.length, Math.floor(rank)) - 1]!;
}

/**
 * ดาเมจที่ผู้เล่นรับเมื่อมีบัฟ DEF +defPct (ดัชนี DEF ฐาน 100 แบบห้องฝึก V108 ward.mjs mitigate)
 * = max(1, round(ดาเมจ × 100 ÷ (100 + defPct))) · DEF +30% จึงไม่ใช่ลดดาเมจตรง 30% · ดาเมจ 0 คงเป็น 0
 */
export function guardedDamage(damage: number, defPct: number): number {
  if (damage <= 0 || defPct <= 0) return damage;
  return Math.max(1, Math.round((damage * 100) / (100 + defPct)));
}

/** สตันจากกระแทกโล่เมื่อมอนชนิดนั้นไม่มีค่าโล่ (สไลม์มี stunMs 1150) */
export const SKILL_STUN_FALLBACK_MS = 1150;

/**
 * R แทงเปิดทาง: ง้าง 214 พุ่ง 264–454 ไกลสุด 360 ทางกว้าง 100 ชนกำแพงหยุดที่ก้าวแรกที่ติด (ไม่ไถลอ้อม)
 * โดนทุกตัวที่ทางพุ่งผ่าน ตัวละ 1 ครั้งต่อการใช้ · เซิร์ฟเวอร์ขยับตัวผู้เล่นเอง (แบบ Dash) · คูลดาวน์ 5 วินาที
 */
export const WARRIOR_THRUST: MoveDef = {
  moveId: "warrior.thrust", name: "แทงเปิดทาง", actor: "player", targeting: "corridor", telegraphed: false,
  durationMs: 794, cooldownMs: 5000,
  width: 100,
  travel: { fromMs: 264, toMs: 454 },
  beats: [{ swingAtMs: 214, atMs: 264, swingEndMs: 454, damage: 68, reach: 360, push: 0, hitStopMs: 40, lunge: 0 }],
};

/**
 * T กระแทกโล่: วงกลมเส้นผ่านศูนย์กลาง 165 (ระยะตีปกติจังหวะแรก) ศูนย์กลางห่างหน้าตัว 82.5 สไลด์สูงสุด 118 หยุดห่างเป้า 96 โดนที่ 302
 * เลือกเป้าที่กำลังตีหรือใกล้สุดในระยะ 283 ไม่มีเป้าใช้ทิศเล็ง · ตัวที่รอด: ขัดท่าที่ง้าง กระเด็น 40 ใน 120 ms (ชนกำแพงหยุด) สตัน · คูลดาวน์ 6 วินาที
 */
/** Short, collision-limited advance. Hit is resolved at the existing 302 ms beat. */
export const SHIELD_ADVANCE = { distance:118, stopGap:96, fromMs:116, toMs:302 } as const;
export const WARRIOR_BASH: MoveDef = {
  moveId: "warrior.bash", name: "กระแทกโล่", actor: "player", targeting: "disk", telegraphed: false,
  durationMs: 784, cooldownMs: 6000,
  radius: 82.5, offset: 82.5,
  travel: { fromMs:SHIELD_ADVANCE.fromMs, toMs:SHIELD_ADVANCE.toMs },
  beats: [{
    swingAtMs: 206, atMs: 302, damage: 50, reach: 165, push: 0, hitStopMs: 56, lunge: 0,
    knockback: { distance: 40, ms: 120 }, interrupt: true, stun: true,
  }],
};

/**
 * G ผ่าหนัก (V102b กระโดดผ่าลงวงกว้าง): วงรีรอบตัว รัศมี 320 แนวตั้ง × 0.62 โดนที่ 696
 * ตัวที่ใกล้ที่สุดรับเต็ม ตัวอื่นรับ 70% (G3.9 เจ้าของสั่ง 25 ธ.ค. เดิม 50% ตาม V53) ไม่เกิน maxTargetsPerBeat ตัว
 */
export const WARRIOR_CLEAVE: MoveDef = {
  moveId: "warrior.cleave", name: "ผ่าหนัก", actor: "player", targeting: "ellipse", telegraphed: false,
  durationMs: 1239, cooldownMs: 7000,
  radius: 320, yScale: 0.62,
  beats: [{ swingAtMs: 506, atMs: 696, damage: 133, reach: 320, push: 0, hitStopMs: 70, lunge: 0, sideFactor: 0.7 }],
};

/**
 * B ตั้งโล่ (V108 บัฟ DEF): รวบพลัง 238 เปิดบัฟ 432 จบท่า 914 · DEF ตาม warriorGuardBuff (ระดับ 1 +10% 8 วินาที)
 * ทุกทิศ ไม่ต้องหัน · กดซ้ำระหว่างบัฟไม่มีผล (ติดคูลดาวน์) ไม่สะสม · ตีปกติ Dash สกิลอื่นไม่ล้างบัฟ · ตาย = ล้าง
 * คูลดาวน์ 12 วินาทีนับจากเริ่มร่าย · guard.durationMs = ระดับ 1 (ระยะจริงตามระดับ)
 */
export const WARRIOR_GUARD: MoveDef = {
  moveId: "warrior.guard", name: "ตั้งโล่", actor: "player", targeting: "self", telegraphed: false,
  durationMs: 914, cooldownMs: 12000,
  guard: { durationMs: 8000 },
  beats: [{ swingAtMs: 238, atMs: 432, damage: 0, reach: 0, push: 0, hitStopMs: 0, lunge: 0 }],
};

/**
 * Y คำรามท้ารบ: วงรีรอบตัว รัศมี 485 (ระยะดาบกวาด + ตีปกติ) แนวตั้ง × 0.68 เริ่มผลที่ 373
 * มอนที่อยู่ในวงหันมาไล่ผู้ใช้นาน 4 วินาที ไม่มีดาเมจ · คูลดาวน์ 10 วินาที
 * taunt.durationMs = ระดับ 1 (ระยะจริงตามระดับ อ่าน warriorTauntMs)
 */
export const WARRIOR_RALLY: MoveDef = {
  moveId: "warrior.rally", name: "คำรามท้ารบ", actor: "player", targeting: "ellipse", telegraphed: false,
  durationMs: 922, cooldownMs: 10000,
  radius: 485, yScale: 0.68,
  taunt: { durationMs: 4000 },
  beats: [{ swingAtMs: 237, atMs: 373, damage: 0, reach: 485, push: 0, hitStopMs: 0, lunge: 0 }],
};

/** (G5.111 28 ธ.ค. 2026) คำรามท้ารบนานขึ้นทุกระดับ: 4 วินาทีที่ระดับ 1 เพิ่มระดับละ 0.5 วินาที (เดิม 4 วินาทีทุกระดับ) · เซิร์ฟเวอร์และหน้าต่างอ่านฟังก์ชันนี้ */
export function warriorTauntMs(rank: number): number {
  return rank >= 1 ? WARRIOR_RALLY.taunt!.durationMs + 500 * (Math.min(10, Math.floor(rank)) - 1) : 0;
}

/** สกิลที่ Warrior ใช้ได้ในวง 1 */
// V47 B · ท่าหมู่และธงสนับสนุน ใช้เวลาในหน่วย ms ทั้งฝั่งภาพและเซิร์ฟเวอร์
export const WARRIOR_STORM: MoveDef = {
  moveId: "warrior.storm", name: "พายุคมดาบ", actor: "player", targeting: "ellipse", telegraphed: false,
  durationMs: 1343, cooldownMs: 14000, radius: 165, yScale: 0.68,
  beats: [293, 620, 947].map(atMs => ({ swingAtMs: atMs - 133, atMs, damage: 40, reach: 165, push: 0, hitStopMs: 20, lunge: 0 })),
};
export const WARRIOR_QUAKE: MoveDef = {
  moveId: "warrior.quake", name: "โล่สะเทือนปฐพี", actor: "player", targeting: "ellipse", telegraphed: false,
  durationMs: 977, cooldownMs: 12000, radius: 320, yScale: 0.68,
  beats: [{ swingAtMs: 302, atMs: 472, damage: 90, reach: 320, push: 0, hitStopMs: 60, lunge: 0 }],
};
export const WARRIOR_VALOR: MoveDef = {
  moveId: "warrior.valor", name: "ธงชัยนักรบ", actor: "player", targeting: "ellipse", telegraphed: false,
  durationMs: 1021, cooldownMs: 30000, radius: 485, yScale: 0.68,
  beats: [{ swingAtMs: 261, atMs: 435, damage: 0, reach: 485, push: 0, hitStopMs: 0, lunge: 0 }],
};

export const TRAITS = {
  steadfast: ["ลดดาเมจระหว่างตั้งโล่", 8, 4, "%"],
  riposte: ["เพิ่มดาเมจสวนกลับ", 15, 5, "%"],
  breather: ["ฟื้น HP เพิ่มทุก 5 วินาที", 1, 0.5, "%"],
  pace: ["ลดการชะลอขณะใช้โล่", 10, 4, "%"],
  hunt: ["คืน MP เมื่อกำจัดศัตรู", 2, 1, " MP"],
  edge: ["พลังสายฟ้าจากคมดาบ", 30, 5, "%"],
  heart: ["เพิ่ม HP สูงสุด", 3, 1, "%"],
  valor: ["เพิ่มพลังโจมตี", 6, 1, "%"],
} as const;
export type Trait = keyof typeof TRAITS;
export function traitValue(key: Trait, rank: number) {
  const [, base, step] = TRAITS[key];
  return rank > 0 ? base + step * (rank - 1) : 0;
}
export function warriorMoveFactor(id: string | undefined, factor: number, pace: number) {
  return id === "warrior.guard" || id === "warrior.bash" || id === "warrior.quake"
    ? factor + (1 - factor) * traitValue("pace", pace) / 100 : factor;
}

export const WARRIOR_SKILLS: Readonly<Record<string, MoveDef>> = {
  [WARRIOR_SKILL1.moveId]: WARRIOR_SKILL1,
  // (G5.13–G5.16) ใช้ได้เมื่อเรียนระดับ 1 ขึ้นไป (ห้องตรวจ) · growth.ts inGame ยังเป็น false จนภาพพร้อม
  [WARRIOR_THRUST.moveId]: WARRIOR_THRUST,
  [WARRIOR_BASH.moveId]: WARRIOR_BASH,
  [WARRIOR_CLEAVE.moveId]: WARRIOR_CLEAVE,
  [WARRIOR_GUARD.moveId]: WARRIOR_GUARD,
  [WARRIOR_RALLY.moveId]: WARRIOR_RALLY,
  [WARRIOR_STORM.moveId]: WARRIOR_STORM,
  [WARRIOR_QUAKE.moveId]: WARRIOR_QUAKE,
  [WARRIOR_VALOR.moveId]: WARRIOR_VALOR,
};

export const WARRIOR_COMBAT = {
  /** จังหวะคอมโบจบแล้วคลิกต่อภายในเวลานี้ได้จังหวะถัดไป เกินแล้วเริ่มจังหวะแรกใหม่ · ทดลอง */
  comboWindowMs: 400,
  /** คลิกก่อนท่าเดิมจบไม่เกินเวลานี้ เซิร์ฟเวอร์จำไว้แล้วเริ่มทันทีที่ท่าเดิมจบ (sim.mjs ใช้ 0.15 วินาที) */
  inputBufferMs: 150,
  /** ยอมให้เป้าอยู่ไกลเกินระยะได้อีกเท่านี้ เผื่อตำแหน่งที่เครื่องผู้เล่นเห็นช้ากว่าเซิร์ฟเวอร์ · ทดลอง */
  reachTolerance: 24,
  /** โอกาสคริติคอล · ทดลอง (ตัวอย่างล่าสุดของ Codex ใช้ 0) */
  criticalChance: 0.05,
  criticalMultiplier: 1.5,
  /** สกิลกวาดโดนได้ไม่เกินกี่ตัวต่อการใช้ · ทดลอง */
  maxTargetsPerBeat: 8,
} as const;
