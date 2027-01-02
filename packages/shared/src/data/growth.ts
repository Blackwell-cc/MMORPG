// ตัวเลขระบบเติบโตทั้งหมดอยู่ไฟล์นี้ไฟล์เดียว: สเตตัส แต้มสเตตัส เลเวลอาชีพ (Job) แต้มสกิล มานา และตารางสกิล
// เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 14 ธันวาคม 2026 ขั้น 1 ของ coord/codex-integration-progress.md)
//
// **ทุกตัวเลขในไฟล์นี้เป็นค่าชั่วคราว รอเจ้าของ** (ข้อเสนอ 3.2 ตกลงแค่ว่ามีสเตตัส 6 ค่า เลเวลให้แต้มสเตตัส
// Job ให้แต้มสกิล และฮันเตอร์ฝึกหัด Job สูงสุด 10) ทุกค่าบอกที่มา:
// - "ตัวอย่าง Codex <ไฟล์>:<บรรทัด>" = เลขจากเดโมของ Codex ซึ่ง Codex เขียนว่าเป็นตัวอย่าง ใช้ชั่วคราวตามที่หัวหน้าสั่ง
// - "Claude ใส่ชั่วคราว" = Codex ไม่มีตัวอย่าง ใส่ไว้ให้ระบบทำงานได้เท่านั้น
// ถ้าเจ้าของไม่ให้ใช้ค่าตัวอย่าง แก้ไฟล์นี้ไฟล์เดียว (เซิร์ฟเวอร์คิดแต้มคงเหลือจากเลเวลทุกครั้ง แก้แล้วมีผลทันที)

import { MAX_LEVEL } from "./progression.ts";
import { PART2_JOB_EXP_TO_NEXT } from "./progression-part2.ts";
import type { StatBlock, StatId } from "../services.ts";
import type { StatFormulaMode } from "../rules/stat-formulas.ts";

/** ลำดับสเตตัสบนจอ (ตามเดโมกระเป๋า V37/V88 ของ Codex: STR AGI VIT INT DEX LUK) */
export const STAT_IDS: readonly StatId[] = ["str", "agi", "vit", "int", "dex", "luk"];

/** ชนิดสกิลตามเอกสาร 3.2: กดใช้ บัฟ ติดตัว */
export type SkillKind = "active" | "buff" | "passive";

export interface SkillDef {
  /** รหัสสกิล = moveId ของท่า (สกิลที่ยังไม่มีท่าในเกมใช้รหัสที่จองไว้ ทีม ก ใช้รหัสเดียวกันตอนทำท่า) */
  id: string;
  /** รหัสในเดโมของ Codex (previews/warrior-skill-planner/catalog.mjs) */
  codexId: string;
  name: string;
  kind: SkillKind;
  /** ระดับที่ได้ฟรีตอนเริ่ม (ไม่ใช้แต้ม) */
  startRank: number;
  maxRank: number;
  /** ต้องมีสกิลนี้ถึงระดับนี้ก่อน (ตรวจหลังลงแต้มทั้งชุด) · null = ไม่มีเงื่อนไข */
  needs: { skillId: string; rank: number } | null;
  /** Additional branches required in the same final allocation, e.g. Archer Wing. */
  alsoNeeds?: { skillId: string; rank: number };
  /** One of these alternatives must meet the given rank, in addition to any required skills. */
  needsAny?: { skillIds: readonly string[]; rank: number };
  pointGate?: { ids: readonly string[]; points: number };
  /** Alternative mastery paths. Any one group is enough, in addition to needs. */
  mastery?: { skillIds: readonly string[]; paths: readonly {count:number; rank:number}[] };
  /** มานาที่ใช้ต่อครั้ง (ทีม ก ใช้ในขั้น 2) · 0 = ติดตัว ไม่ใช้มานา */
  mpCost: number;
  /**
   * มีท่าในเกมแล้วหรือยัง · false = ลงแต้มไม่ได้ (เซิร์ฟเวอร์ตอบ "skill-not-ready") หน้าต่างแสดงว่ายังไม่เปิด
   * เปลี่ยนเป็น true เมื่อทีม ก ทำท่าเสร็จ (ขั้น 4 รอภาพท่าจาก Codex)
   */
  inGame: boolean;
}

/** ตัวเลขระบบเติบโต · ค่าชั่วคราวทั้งหมด */
export const GROWTH = {
  stats: {
    /** ค่าเริ่มต้นของแต่ละสเตตัสก่อนลงแต้ม · ตัวอย่าง Codex previews/inventory/app.mjs:67 (values=[18,11,14,3,9,5]) · รอเจ้าของ */
    base: { str: 18, agi: 11, vit: 14, int: 3, dex: 9, luk: 5 } satisfies StatBlock as StatBlock,
    /** ค่าสูงสุดของสเตตัสหนึ่งค่า (รวมค่าเริ่มต้น) · Claude ใส่ชั่วคราว (เพดาน 99 แบบเกมแนว Ragnarok) · รอเจ้าของ */
    max: 99,
  },
  statPoints: {
    /** แต้มสเตตัสที่มีตอนเลเวล 1 · ตัวอย่าง Codex previews/inventory/app.mjs:67 (points=5) · รอเจ้าของ */
    start: 5,
    /** แต้มสเตตัสที่ได้ทุกครั้งที่เลเวลตัวละครขึ้น 1 ขั้น · Claude ใส่ชั่วคราว (Codex ไม่มีตัวอย่าง) · รอเจ้าของ */
    perLevel: 3,
  },
  job: {
    /** อาชีพเริ่มต้น ฮันเตอร์ฝึกหัด (เอกสาร 3.2 ตกลงแล้ว) · รหัสชั่วคราว */
    startJobId: "hunter-trainee",
    /** เลเวลอาชีพสูงสุดของฮันเตอร์ฝึกหัด · เอกสาร 3.2 ตกลงแล้ว (เปลี่ยนอาชีพที่ Lv 10 / Job 10 ทำภายหลัง) */
    maxLevel: 10,
    /** (G4.34 เจ้าของตัดสิน 27 ธ.ค. 2026) เลเวลอาชีพสูงสุดของ Warrior Mage Archer เท่าเลเวลตัวละครสูงสุด · อ่านผ่าน jobMaxLevelOf (rules/growth.ts) */
    classMaxLevel: MAX_LEVEL, // เท่าเลเวลตัวละครเสมอ (G4.39 เจ้าของสั่ง 29 ธ.ค. 2026 · เดิม 49)
    /** Job EXP ที่ต้องเก็บเพื่อขึ้นจาก Job Lv นั้น (ช่อง 0 = Job 1 → 2) ก่อนเปลี่ยนอาชีพ (Novice และฮันเตอร์ฝึกหัด) */
    // (G3.9 G6.92 ทีม H 25 ธ.ค.) ×2.6 ตามตาราง EXP ตัวละคร Lv 2–10 ที่ใหญ่ขึ้น: Job EXP มาจากการล่า ถ้าคงเดิม Job 10 (แต้มสกิลครบ) มาตั้งแต่ Lv 6
    // ค่าใหม่ Job 10 มาราว Lv 9 ทั้งคนล่าล้วนและคนทำเควส (เดิม 60 90 130 180 240 310 390 480 580)
    // (G4.31 26 ธ.ค.) ลดตามตาราง EXP ตัวละคร (เดิม 160 230 340 470 620 810 1010 1250 1510): Job 10 ยังมาราว Lv 9–10
    expToNext: [80, 120, 170, 240, 320, 410, 520, 640, 770] as readonly number[],
    /** (G4.27 เจ้าของอนุมัติ 23 ธ.ค.) หลังเปลี่ยนอาชีพที่ Lv 10: Job 10 มาราวเลเวล 15 */
    // (G4.31 26 ธ.ค.) ลดตามตาราง EXP Lv 10–20 (เดิม 250 450 700 900 1150 1400 1700 2050 2500) · Job 10 ยังมาราวเลเวล 15
    // (G4.34 27 ธ.ค.) Job 10 → 49: Job EXP = ครึ่งหนึ่งของ EXP ล่า ขั้นละราว 0.87 เลเวลตัวละคร ต่อจาก Job 10 ที่ Lv 15
    // คนที่ล่าอย่างเดียวถึง Job 49 ตอนราว Lv 48.8 · ตัวละคร Lv 49 แล้วยังได้ Job EXP ต่อ คนที่เปลี่ยนอาชีพช้าจึงตามทัน
    classExpToNext: [...[
      175, 310, 485, 625, 800, 970, 1180, 1420, 1735,
      1950, 2350, 2600, 2700, 2850, 3050, 3350, 3850, 4400, 4900,
      5400, 5850, 6200, 6550, 7000, 7450, 7900, 8350, 8750, 9200,
      9700, 10250, 10850, 11450, 12050, 12600, 13100, 13600, 14150, 14650,
      15350, 15950, 16550, 17150, 17750, 18250, 18750, 19350, 19900,
      20500, // (G4.39) Job 49 → 50
    ], ...PART2_JOB_EXP_TO_NEXT].slice(0, MAX_LEVEL - 1) as readonly number[],
    /**
     * Job EXP ที่ได้ต่อ EXP ตัวละคร 1 หน่วยเมื่อล่ามอน (ทีม ก ใช้ในขั้น 2) · ตัวอย่าง Codex
     * previews/field-hud/hud32.mjs:73 ("ได้รับ 24 Base EXP และ 12 Job EXP" = ครึ่งหนึ่ง) · รอเจ้าของ
     */
    expPerBaseExp: 0.5,
  },
  skillPoints: {
    /** แต้มสกิลตอน Job Lv 1 · Claude ใส่ชั่วคราว (เดโม Codex มี 12 แต้มแต่เป็นตัวละคร Lv 12 Job 4 คนละช่วง) · รอเจ้าของ */
    start: 0,
    /** แต้มสกิลที่ได้ทุกครั้งที่ Job Lv ขึ้น 1 ขั้น · Claude ใส่ชั่วคราว (Codex ไม่มีตัวอย่าง) · รอเจ้าของ */
    perJobLevel: 1,
    /**
     * (G5.92 เจ้าของสั่ง 25 ธ.ค. 2026) แต้มที่ผังอาชีพแรก (Warrior Archer Mage) ได้ตั้งแต่ Job 1 แทนระดับฟรีเดิม
     * (G5.108 เจ้าของสั่ง 27 ธ.ค. 2026) 9 แต้ม = แต้มที่ Novice เก็บได้ครบถึง Job 10 เปลี่ยนอาชีพแล้วได้คืนครบ (เดิม 5) · ผัง Novice ไม่ได้ (ใช้ start ข้างบน) · แต้มคิดใหม่ทุกครั้ง ไม่บันทึก
     */
    // (G4.63 เจ้าของสั่ง 2 ม.ค. 2027 14:00) ลองแบบ Job ละ 1 แต้มล้วน (1 แต้มที่ Job 1) อยู่ราว 1 ชั่วโมง แล้วเจ้าของให้กลับมาใช้แบบนี้
    classStart: 9,
    /**
     * (G5.103) ผัง Mage ได้แต้มจาก Job เป็นสองเท่า · (G4.34 27 ธ.ค.) เฉพาะถึง Job นี้: แต้มที่ Mage มีอยู่ไม่ลด
     * หลังจากนั้น Job ละ 1 แต้มเท่าอาชีพอื่น (ที่ Job 50 = 67 จาก 114 ระดับ ถ้าสองเท่าตลอดจะได้ 101 จนแทบไม่ต้องเลือก)
     */
    mageExtraUntilJob: 10,
  },
  mp: {
    /** มานาสูงสุด (ยังไม่คิดจากสเตตัส) · ตัวอย่าง Codex previews/field-hud/hud32.mjs:34 ("MP 84 / 120") · รอเจ้าของ */
    max: 120,
    /**
     * มานาฟื้นต่อวินาที ตอนยืนอยู่ (ไม่ล้ม ไม่หลุด) ทั้งตอนสู้และไม่สู้ · null = ไม่ฟื้น
     * **ทีม ก ใส่ชั่วคราว 14 ธ.ค. (Codex ไม่มีตัวอย่าง) · รอเจ้าของ** 2 ต่อวินาที = จาก 0 เต็ม 120 ใน 1 นาที
     * ใช้ดาบกวาดรัวได้ราว 20 ครั้งจากมานาเต็ม แล้วหลังจากนั้นได้ทุก 4 วินาที
     */
    regenPerSecond: 2 as number | null,
    /** ล้มแล้วฟื้นที่จุดเกิด: true = มานาเต็มเหมือน HP · false = เท่าตอนล้ม · ทีม ก เสนอเต็มเหมือน HP (14 ธ.ค.) · รอเจ้าของ */
    refillOnRespawn: true as boolean,
    /**
     * สกิลติดตัว "แรงใจนักล่า" (warrior.hunt) คืนมานาให้ทุกคนที่ได้ส่วนแบ่ง EXP ของมอนตัวนั้น
     * ตัวอย่าง Codex previews/skills/rules.mjs:15 (ระดับ 1 คืน 2 · +1 ต่อระดับ) · **ปิดอยู่** เปิดเมื่อเจ้าของตกลงและสกิลมีในเกม
     */
    huntRefund: { enabled: true as boolean, skillId: "warrior.hunt", base: 2, perRank: 1 },
  },
  /**
   * สูตรสเตตัส → ดาเมจ/HP (ลูกทีม ก 14 ธ.ค. · ข้อเสนอ coord/stat-formulas-proposal.md) · **ปิดอยู่ รอเจ้าของเลือกแบบ**
   * "off" = สเตตัสไม่มีผล (เท่าวันนี้) · ตัวเลือก "relative" (ทีม ก แนะนำ) "codex" "hybrid" "codexTotal" ดูตัวเลขใน rules/stat-formulas.ts
   * เปิดแล้วยังต้องต่อสายในเซิร์ฟเวอร์ (ดาเมจ + HP สูงสุด) ตามข้อเสนอ ตอนนี้ยังไม่มีโค้ดเกมเรียกใช้
   */
  statFormula: {
    mode: "off" as StatFormulaMode,
  },
} as const;

/**
 * (G5.111 เจ้าของสั่ง 28 ธ.ค. 2026) ระดับที่สกิลก่อนหน้าต้องถึงก่อนเรียนสกิลถัดไป · เกณฑ์เดียวทุกอาชีพ ทุกขั้น
 * ระดับสูงสุดของสกิลทุกท่าทุกอาชีพ (รวม Novice) เป็น 5 หรือ 10 เท่านั้น · ตรวจด้วย packages/shared/test/rules/skill-tree-5-10.test.ts
 */
export const SKILL_STEP_RANK = 5;

/**
 * สกิลคลาส 1 ของ Warrior ตามเดโมผังเรียน B ของ Codex · ชื่อและชนิดจาก previews/warrior-skill-planner/catalog.mjs
 * startRank maxRank needs mpCost = ตัวอย่าง Codex previews/skills/rules.mjs:5-15 (ตาราง tuning) · รอเจ้าของ
 * ผัง V47 B ทั้ง 16 สกิล · คำถามเปิด: ฮันเตอร์ฝึกหัดควรเรียนสกิล Warrior ได้ไหม (ดู coord/growth-contract.md)
 */
export const SKILLS: readonly SkillDef[] = [
  { id: "warrior.skill1", codexId: "sweep", name: "ดาบกวาด", kind: "active", startRank: 0, maxRank: 10, needs: { skillId: "warrior.thrust", rank: SKILL_STEP_RANK }, mpCost: 8, inGame: true },
  { id: "warrior.thrust", codexId: "thrust", name: "แทงเปิดทาง", kind: "active", startRank: 0, maxRank: 10, needs: null, mpCost: 12, inGame: true },
  { id: "warrior.bash", codexId: "bash", name: "กระแทกโล่", kind: "active", startRank: 0, maxRank: 10, needs: null, mpCost: 10, inGame: true },
  { id: "warrior.cleave", codexId: "cleave", name: "ผ่าหนัก", kind: "active", startRank: 0, maxRank: 10, needs: { skillId: "warrior.skill1", rank: SKILL_STEP_RANK }, mpCost: 16, inGame: true },
  { id: "warrior.guard", codexId: "guard", name: "ตั้งโล่", kind: "buff", startRank: 0, maxRank: 10, needs: { skillId: "warrior.bash", rank: SKILL_STEP_RANK }, mpCost: 10, inGame: true },
  { id: "warrior.rally", codexId: "rally", name: "คำรามท้ารบ", kind: "active", startRank: 0, maxRank: 10, needs: { skillId: "warrior.guard", rank: SKILL_STEP_RANK }, mpCost: 14, inGame: true },
  { id: "warrior.steadfast", codexId: "steadfast", name: "ตั้งหลัก", kind: "passive", startRank: 0, maxRank: 10, needs: null, mpCost: 0, inGame: true },
  { id: "warrior.riposte", codexId: "riposte", name: "สวนจังหวะ", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.bash", rank: SKILL_STEP_RANK }, mpCost: 0, inGame: true },
  { id: "warrior.breather", codexId: "breather", name: "พักหายใจ", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.steadfast", rank: SKILL_STEP_RANK }, mpCost: 0, inGame: true },
  { id: "warrior.pace", codexId: "pace", name: "ก้าวมั่นคง", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.guard", rank: SKILL_STEP_RANK }, mpCost: 0, inGame: true },
  { id: "warrior.hunt", codexId: "hunt", name: "แรงใจนักล่า", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.breather", rank: SKILL_STEP_RANK }, mpCost: 0, inGame: true },
  { id: "warrior.edge", codexId: "edge", name: "คมสายฟ้า", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.skill1", rank: SKILL_STEP_RANK }, mpCost: 0, inGame: true },
  { id: "warrior.storm", codexId: "storm", name: "พายุคมดาบ", kind: "active", startRank: 0, maxRank: 10, needs: { skillId: "warrior.cleave", rank: SKILL_STEP_RANK }, mpCost: 20, inGame: true },
  { id: "warrior.quake", codexId: "quake", name: "โล่สะเทือนปฐพี", kind: "active", startRank: 0, maxRank: 10, needs: { skillId: "warrior.rally", rank: SKILL_STEP_RANK }, mpCost: 18, inGame: true },
  { id: "warrior.heart", codexId: "heart", name: "หัวใจเหล็ก", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.steadfast", rank: SKILL_STEP_RANK }, mpCost: 0, inGame: true },
  { id: "warrior.valor", codexId: "valor", name: "ธงชัยนักรบ", kind: "buff", startRank: 0, maxRank: 10, needs: { skillId: "warrior.hunt", rank: SKILL_STEP_RANK }, mpCost: 20, inGame: true },
];

export const SKILL_BY_ID: ReadonlyMap<string, SkillDef> = new Map(SKILLS.map((s) => [s.id, s]));

/**
 * (G5.92) ระดับฟรีที่อาชีพแรกเคยได้ก่อนรุ่นนี้ (startRank เดิม) · ใช้ครั้งเดียวต่อตัวละครที่เปลี่ยนอาชีพไปก่อนแล้ว
 * เซิร์ฟเวอร์ย้ายระดับเหล่านี้เข้า skill_ranks ตอนเข้าเกม (ใบรับ class-skills:from-zero:v1) ระดับจริงจึงเท่าเดิมทุกท่า
 * ห้ามแก้ตัวเลข: เป็นประวัติของรุ่นก่อน ไม่ใช่ค่าที่ปรับได้
 */
export const FREE_RANKS_BEFORE_G592: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  warrior: { "warrior.skill1": 2, "warrior.thrust": 1, "warrior.bash": 1, "warrior.steadfast": 1 },
  archer: { "archer.volley": 1, "archer.brand": 1, "archer.seed": 1 },
  mage: { "mage541.fire.1": 1 },
};
