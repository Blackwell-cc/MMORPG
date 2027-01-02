import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";
import {book as clericBook,limit as clericLimit} from "@upclass/shared/data/cleric-plan.ts";
import { CLERIC_SKILLS } from "@upclass/shared/data/cleric.ts";
import { ASSASSIN_SKILL_BOOK, TRIAL_POINTS, DAGGERS, critPoints } from "@upclass/shared/data/assassin.ts";
import { GROWTH, STAT_IDS } from "@upclass/shared/data/growth.ts";
import { emptyGearTotals, type GearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { openingStats, openingClass, seatCombatStats, gearEffectsOn, GearFractions, equippedStats } from "./combat-stats.ts";
import { noBonus, type BonusTotals } from "@upclass/shared/data/training.ts";
// ระบบเติบโตในห้องแมพ (ทุ่งและเมืองใช้ชุดเดียวกัน) · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026)
//
// ใครเห็นอะไร:
// - ทุกคน: PlayerState.jobLevel (สถานะห้อง)
// - เจ้าของตัวละครคนเดียว: มานา Job EXP สเตตัส แต้ม ระดับสกิล ผ่าน S2C.growth (GrowthSnapshot)
//
// ลงแต้ม (C2S.allocateStats / C2S.learnSkills):
// - requestId ผิดรูป = rejected "bad-request" · ถือตั๋วย้ายแมพ (คำขอใหม่) = rejected "transferring" · บันทึกพัง = rejected "save-error"
// - คำขอเดิมระหว่างทำหรือหลังเสร็จในห้องนี้ = งานเดียวกัน ผลเดียวกัน (จำ 64 คำขอล่าสุดต่อผู้เล่น)
// - คำขอที่สำเร็จแล้ว (ห้องไหนก็ได้ ก่อนปิดเปิดเซิร์ฟเวอร์ก็ได้) ฐานข้อมูลตอบผลเดิม repeated: true ไม่หักแต้มซ้ำ
// - ออกห้อง/ย้ายห้อง: ห้องรองานที่ค้าง (settle) ก่อน ห้องถัดไปจึงโหลดค่าล่าสุด
//
// ทีม ก (ขั้น 2) ใช้ GrowthSeat: mp / maxMp / jobExp / jobLevel แล้วเรียก markDirty() ห้องส่ง S2C.growth ให้เองไม่เกินรอบละครั้ง (flushGrowth)

import { randomUUID } from "node:crypto";
import { ARCHER_SKILL_BOOK, SIGHT, sightBonus } from "@upclass/shared/data/archer.ts";
import { classStartPoints, skillPointsEarned, skillPointsLeft, skillRankOf, skillRanksOf, sumLearned } from "@upclass/shared/rules/growth.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { REJECT_TRANSFERRING, S2C, type AllocateStatsResult, type GrowthSnapshot, type LearnSkillsResult, type RejectedEvent } from "@upclass/shared";
import {
  decideAllocate,
  decideLearn,
  effectiveStats,
  growthSnapshot,
  playerMaxMp,
  type JobLevelResult,
} from "@upclass/shared/rules/growth.ts";
import type { GrowthRecord, StatBlock } from "@upclass/shared";
import { getServices } from "../services.ts";
import type { GrowthLedger, GrowthLoad } from "../persistence/types.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { MAX_REQUEST_ID_LENGTH } from "../loot/rules.ts";
import { createMemoryGrowthLedger } from "./memory-growth.ts";
import { combatStatsOn } from "./combat-stats.ts";
import { noviceModeOn } from "./novice-mode.ts";
import { allocateNovice, noviceClassOf, noviceCombat, noviceOverspent, novicePlanCost, novicePointsLeft, noviceStats, type NoviceGear } from "@upclass/shared/rules/novice.ts";
import { NOVICE_SKILL_BOOK, NOVICE_SKILLS } from "@upclass/shared/data/novice-skills.ts";
import { isClassSkill, noviceLearned, noviceSkillPointsLeft, noviceSkillValue, skillResetNeedsTicket } from "@upclass/shared/rules/novice-skills.ts";

/** จำงานลงแต้มล่าสุดต่อผู้เล่นไม่เกินเท่านี้ (เหมือนร้าน) */
const JOB_MEMORY = 64;

type Sendable = { send(type: string, payload: unknown): void };

/** ตัวในหน่วยความจำแยกตามชุดบริการ (บริการที่ไม่มีช่อง growth) */
let fallbacks = new WeakMap<object, GrowthLedger>();

/** ช่อง growth ของบริการ ถ้าไม่มีใช้ตัวในหน่วยความจำของบริการชุดนั้น (Job EXP ไม่ถูกบันทึกในกรณีนั้น) */
export function growthLedger(): GrowthLedger {
  const services = getServices();
  if (services.growth) return services.growth;
  let ledger = fallbacks.get(services);
  if (!ledger) {
    ledger = createMemoryGrowthLedger();
    fallbacks.set(services, ledger);
  }
  return ledger;
}

/** ทดสอบเท่านั้น: ล้างตัวในหน่วยความจำทุกชุด */
export function resetMemoryGrowth(): void {
  fallbacks = new WeakMap();
}

/** โหลดข้อมูลเติบโตตอนเข้าห้อง (เรียกใน onAuth หลังได้ที่นั่งแล้ว ห้องเก่าบันทึกเสร็จแล้ว) */
export function loadGrowthFor(playerId: string): Promise<GrowthLoad> {
  return growthLedger().loadGrowth(playerId);
}

/**
 * (G4.35) ข้อมูลเติบโตตอนเข้าห้อง · statsRefunded = แต้มสเตตัสที่เพิ่งคืนให้ในการโหลดครั้งนี้
 * (G5.111) skillsRefunded = แต้มสกิลที่เพิ่งคืนให้ในการโหลดครั้งนี้
 */
export type EntryGrowth = GrowthLoad & { statsRefunded?: number; skillsRefunded?: number };

/** โหลดตอนเข้าห้อง แล้วคืนแต้มที่ค้างจากการเปลี่ยนกติกา (สเตตัส G4.35 · สกิล G5.111) · ห้องเรียกเฉพาะตัวละครที่ยังไม่อยู่ในห้องนั้น */
export async function loadEntryGrowth(playerId: string, level: number, room: string): Promise<EntryGrowth> {
  const load = await loadGrowthFor(playerId);
  if (!noviceModeOn()) return load;
  return refundSkills(await refundAssassin(await refundStats(load, playerId, level, room), playerId, level, room), playerId, room);
}

/**
 * (G4.40 เจ้าของสั่ง 30 ธ.ค. 2026) Assassin ใช้ AGI เพิ่มพลังโจมตีแทน STR: ตัวที่ลง STR มากกว่า AGI ได้แต้มคืนทั้งหมดฟรีครั้งเดียว
 * รหัสรายการคงที่ใน growth_requests จึงไม่คืนซ้ำแม้เข้าสองหน้าพร้อมกัน ไม่เปลี่ยนรุ่นฐานข้อมูล · บันทึกไม่ได้ = เข้าเกมต่อด้วยแต้มเดิม ลองใหม่ครั้งหน้า
 */
export const ASSASSIN_STAT_REFUND = "stat-refund:assassin-agi:v1";
async function refundAssassin(load: EntryGrowth, playerId: string, level: number, room: string): Promise<EntryGrowth> {
  const misplaced = (s: StatBlock) => s.str > s.agi;
  if (load.jobId !== "assassin" || !misplaced(load.record.statsAdded)) return load;
  try {
    const out = await growthLedger().commitStats({
      playerId,
      requestId: ASSASSIN_STAT_REFUND,
      decide: (current) => misplaced(current.statsAdded)
        ? { ok: true, statsAdded: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 }, added: {}, spent: novicePlanCost(current.statsAdded) }
        : { ok: false, reason: "nothing-to-add" },
    });
    if (out.repeated || !out.decision.ok) return { ...load, record: out.record };
    const statsRefunded = novicePointsLeft(level, out.record.statsAdded);
    console.info(`[${room}] assassin stat refund ${playerId}: Lv ${level}, points back ${statsRefunded}`);
    return { ...load, record: out.record, statsRefunded };
  } catch (err) {
    console.error(`[${room}] คืนแต้มสเตตัส Assassin ไม่สำเร็จ (ระบบบันทึก)`, err);
    return load;
  }
}

/**
 * (G5.111 เจ้าของสั่ง 28 ธ.ค. 2026) ผังสกิลใหม่ทุกอาชีพ: ตัวละครเดิมได้แต้มสกิลคืนทั้งหมดฟรี 1 ครั้งต่อตัว
 * (G4.63 เจ้าของสั่ง 2 ม.ค. 2027 14:00) แต้มกลับเป็นแบบเดิม: คนที่ถูกคืนแต้มในรอบ Job ละ 1 แต้ม (G4.60) ได้แต้มที่เหลือเพิ่มเองทันที จึงไม่คืนซ้ำ
 * ใช้รายการรีเซ็ตสกิลเดิม (skill_reset_requests) ด้วยรหัสคงที่ จึงไม่เปลี่ยนรุ่นฐานข้อมูล ไม่ใช้ตั๋ว และทำซ้ำไม่ได้ทั้งเข้าใหม่ ย้ายแมพ และสองหน้าพร้อมกัน
 * ยังไม่ได้ลงแต้ม = จดไว้เฉย ๆ ไม่บอกอะไร (ตัวละครใหม่จึงไม่ถูกคืนแต้มทีหลัง) · บันทึกไม่ได้ = เข้าเกมด้วยผังเดิม แล้วลองใหม่ครั้งหน้า
 */
export const SKILL_TREE_REFUND = "skill-refund:tree-5-10:v1";
/** รอบ 2 ม.ค. 2027 13:44–บ่าย (G4.60) ยกเลิกแล้ว · ตัวที่มีรหัสนี้ผ่านการคืนแต้มมาแล้ว */
const ONE_PER_JOB_REFUND = "skill-refund:one-per-job:v1";
async function refundSkills(load: EntryGrowth, playerId: string, room: string): Promise<EntryGrowth> {
  const ledger = growthLedger();
  if (!ledger.resetSkills) return load;
  try {
    // decide ที่ตอบ ok: false ไม่เขียนอะไร ใช้ถามว่าเคยมีรหัสนี้ไหมเท่านั้น
    const seen = await ledger.resetSkills({ playerId, requestId: ONE_PER_JOB_REFUND, decide: () => ({ ok: false, reason: "nothing-to-reset" }) });
    if (seen.repeated) return { ...load, record: seen.record };
    const out = await ledger.resetSkills({
      playerId,
      requestId: SKILL_TREE_REFUND,
      decide: (current) => ({ ok: true, refunded: sumLearned(current.skillsLearned) }),
    });
    if (out.repeated || !out.decision.ok || !out.decision.refunded) return { ...load, record: out.record };
    console.info(`[${room}] skill refund ${playerId}: ${out.decision.refunded} points back`);
    return { ...load, record: out.record, skillsRefunded: out.decision.refunded };
  } catch (err) {
    console.error(`[${room}] คืนแต้มสกิลไม่สำเร็จ (ระบบบันทึก)`, err);
    return load;
  }
}

/**
 * (G4.35 แชมป์ ทีม H 27 ธ.ค. 2026) โหลดตอนเข้าห้อง: ตัวละครที่ลงแต้มไว้เกินแต้มของเลเวลตามราคาใหม่ ได้แต้มสเตตัสคืนทั้งหมด 1 ครั้ง
 * บันทึกลงฐานข้อมูลก่อนเข้าห้อง ตัดสินจากค่าในรายการบันทึกเดียวกัน (สองหน้าเข้าพร้อมกัน = คนแรกคืน คนหลังเห็นว่าพอดีแล้ว)
 * คืนแล้วลงเกินไม่ได้อีก (allocateNovice) จึงไม่ต้องมีเครื่องหมายในเซฟ · ห้องเรียกเฉพาะตัวละครที่ยังไม่อยู่ในห้อง (ตัวที่เล่นอยู่ผ่านทางนี้มาแล้ว)
 * บันทึกไม่ได้ = เข้าเกมได้ตามปกติด้วยค่าเดิม (แต้มเหลือ 0) แล้วลองใหม่ครั้งหน้า
 */
async function refundStats(load: EntryGrowth, playerId: string, level: number, room: string): Promise<EntryGrowth> {
  if (!noviceOverspent(level, load.record.statsAdded)) return load;
  try {
    const out = await growthLedger().commitStats({
      playerId,
      requestId: `stat-refund-${randomUUID()}`,
      decide: (current) => noviceOverspent(level, current.statsAdded)
        ? { ok: true, statsAdded: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 }, added: {}, spent: novicePlanCost(current.statsAdded) }
        : { ok: false, reason: "nothing-to-add" },
    });
    if (out.repeated || !out.decision.ok) return { ...load, record: out.record };
    const statsRefunded = novicePointsLeft(level, out.record.statsAdded);
    console.info(`[${room}] stat refund ${playerId}: Lv ${level}, build cost ${out.decision.spent}, points back ${statsRefunded}`);
    return { ...load, record: out.record, statsRefunded };
  } catch (err) {
    console.error(`[${room}] คืนแต้มสเตตัสไม่สำเร็จ (ระบบบันทึก)`, err);
    return load;
  }
}

/** คำตอบที่ตัดสินแล้ว · ตอนส่งเติม growth ปัจจุบันทุกครั้ง */
type Decided =
  | { type: typeof S2C.allocateStatsResult; payload: Omit<AllocateStatsResult, "growth">; ok: boolean }
  | { type: typeof S2C.learnSkillsResult; payload: Omit<LearnSkillsResult, "growth">; ok: boolean };

/** ข้อมูลเติบโตของผู้เล่น 1 คนในห้อง (อยู่ฝั่งเซิร์ฟเวอร์ ส่งให้เจ้าของผ่าน S2C.growth) */
export class GrowthSeat {
  readonly noviceProfile = noviceModeOn();
  jobId: string;
  jobLevel: number;
  jobExp: number;
  mp: number;
  maxMp: number;
  record: GrowthRecord;
  /** ค่าเปลี่ยนแล้วยังไม่ได้ส่ง (flushGrowth ส่งแล้วล้าง) */
  dirty = false;
  /** (G4.35) แต้มที่เพิ่งคืนตอนเข้าห้อง ยังไม่ได้บอกผู้เล่น (sendGrowth บอกครั้งเดียวแล้วล้าง) */
  statsRefunded = 0;
  /** (G5.111) แต้มสกิลที่เพิ่งคืนตอนเข้าห้อง ยังไม่ได้บอกผู้เล่น (แบบเดียวกัน) */
  skillsRefunded = 0;
  /** (G4.20 ทีม H) ตัวละคร Mage และ Archer ทดลอง: ค่าพลัง Warrior ไม่ใช้ แม้สวิตช์ UPCLASS_COMBAT_STATS เปิด (ห้องตั้งตอนสร้างตัวละคร) */
  trialRanged = false;
  /** (G8.33 · G7.75) ค่าจากอุปกรณ์ที่สวมและใช้ได้จริง · ห้องตั้งผ่าน rooms/gear.ts syncGearBonus เท่านั้น */
  gearBonus: BonusTotals = noBonus();
  archerTrial = false;
  worn = emptyGearTotals();
  fractions = new GearFractions();


  get mageSkills(): boolean { return this.trialRanged && !this.archerTrial && !this.clericTrial; }
  /** (G5.81 แชมป์ ทีม H) ตัวละครสาย Novice ที่ยังไม่เปลี่ยนอาชีพ: ใช้ผังสกิล Novice (data/novice-skills.ts) เท่านั้น */
  get noviceTree(): boolean { return this.noviceProfile && noviceClassOf(this.jobId) === "novice"; }
  /** (G5.81) ผลของสกิล Novice ตามระดับที่ลงไว้ · ไม่อยู่ผัง Novice (เปลี่ยนอาชีพแล้ว) = 0 ท่าติดตัว Novice หยุดทำงาน */
  noviceValue(id: string): number { return this.noviceTree ? noviceSkillValue(this.record.skillsLearned, id) : 0; }
  get mageSkillTesting(): boolean {
    return this.mageSkills && process.env.UPCLASS_ENV !== "production" && process.env.UPCLASS_MAGE_TEST_POINTS === "1";
  }
  get mageBonusPoints(): number {
    if(!this.mageSkills) return 0;
    // (G4.34) สองเท่าถึง Job 10 เท่านั้น (แต้มที่มีอยู่ไม่ลด) หลังจากนั้น Job ละ 1 แต้มเท่าอาชีพอื่น
    if(!this.mageSkillTesting) return skillPointsEarned(Math.min(this.jobLevel, GROWTH.skillPoints.mageExtraUntilJob), this.jobId);
    const maxSpend=[...MAGE_SKILL_BOOK.values()].reduce((sum,skill)=>sum+skill.maxRank-skill.startRank,0);
    return Math.max(0,maxSpend-skillPointsEarned(this.jobLevel, this.jobId)-this.classPoints);
  }
  /** (G5.92) แต้มตั้งต้นของผังอาชีพ (9 · G5.108 · G4.63) · ผัง Novice 0 · คิดทุกครั้งจากผังปัจจุบัน ไม่บันทึก */
  get classPoints(): number { if(this.clericFull && !this.noviceProfile)return clericLimit-skillPointsEarned(this.jobLevel,this.jobId); return this.assassinTrial && !this.noviceProfile ? TRIAL_POINTS - skillPointsEarned(this.jobLevel) : classStartPoints(this.noviceTree); }
  mageSkillRank(id: string): number {
    const skill=MAGE_SKILL_BOOK.get(id);
    if (!this.mageSkills || !skill) return 0;
    const ranks=this.record.skillsLearned;
    if (skill.pointGate && skill.pointGate.ids.reduce((n,k)=>n+this.mageSkillRank(k),0)<skill.pointGate.points) return 0;
    return skillRankOf(ranks,skill);
  }

  assassinTrial = false;
  clericTrial = false;
  get clericFull(){return this.clericLight && (this.noviceProfile || process.env.UPCLASS_CLERIC_FULL==="1");}
  get clericLight(){return this.clericTrial && (this.noviceProfile ? this.jobId==="cleric" : process.env.UPCLASS_ENV!=="production" && process.env.UPCLASS_CLERIC_LIGHT==="1");}
  configureTrial(ranged: boolean, archer: boolean, assassin = false, cleric = false) {
    this.clericTrial = cleric;
    this.assassinTrial = assassin;
    this.trialRanged = ranged;
    this.archerTrial = archer;
    if (openingClass(this) === "mage") this.mp = this.maxMp = GROWTH.mp.max + 32;
  }

  setGear(next: GearTotals, initial = false) {
    this.maxMp += next.mp - this.worn.mp;
    this.mp = initial ? this.maxMp : Math.min(this.mp,this.maxMp);
    this.worn = next;
    this.gearBonus = {atk:next.atk,matk:next.matk,def:next.def,hp:next.hp};
    this.fractions = new GearFractions();
  }
  /**
   * (G7.103 แชมป์) ค่าจากอุปกรณ์ที่สูตร Novice ใช้: gearBonus (atk matk def hp) และ MP จากของที่สวม
   * (เส้น MP ของตำรา ออปชัน MP ที่สุ่มได้ และ MP จากชุด ซึ่ง activeGearTotals รวมไว้ใน worn.mp แล้ว)
   * ไม่มี MP ตรงนี้ refreshNoviceMp คิด MP สูงสุดใหม่ทุก snapshot แล้วตัด MP จากอุปกรณ์ทิ้ง
   * (G7.108 แชมป์ เจ้าของรับ 22 ธ.ค.) สเตตัสและ MDEF จากของที่สวมเข้าสูตร Novice ด้วย (ทุกตัวละครทาง Novice รวมที่เปลี่ยนอาชีพแล้ว)
   * worn มาจาก activeGearTotals ตัวเดียวกับหน้าตัวละคร · ถอดของ = worn ว่าง = ค่าเดิมทุกตัว
   */
  noviceGear(): NoviceGear {
    // (G4.37) bonus: โอกาสคริติคอลจากออปชั่นและโบนัสเซต · ดาเมจ ลดโล่ และ guard ห้องคิดเองตอนตีและโดนตี
    return { ...this.gearBonus, mp: this.worn.mp, mdef: this.worn.mdef, stats: { ...this.worn.stats }, ...(this.worn.bonus && { bonus: this.worn.bonus }) };
  }
  /** งานลงแต้มต่อ "ชนิด:requestId" */
  readonly jobs = new Map<string, Promise<Decided>>();
  classWork: Promise<void> = Promise.resolve();

  constructor(load: EntryGrowth, level: number) {
    this.statsRefunded = load.statsRefunded ?? 0;
    this.skillsRefunded = load.skillsRefunded ?? 0;
    this.jobId = load.jobId;
    this.jobLevel = load.jobLevel;
    this.jobExp = load.jobExp;
    this.record = load.record;
    this.maxMp = playerMaxMp(level, effectiveStats(load.record.statsAdded));
    if (this.noviceProfile) this.maxMp = noviceCombat(level, noviceClassOf(this.jobId), this.record.statsAdded).maxMp;
    // มานาไม่บันทึก: เข้าเกมใหม่เต็มเหมือน HP
    this.mp = this.maxMp;
  }

  get sightRank(): number {
    return this.archerTrial ? sightBonus(this.record.skillsLearned[SIGHT.id] ?? 0) : 0;
  }

  /** (G5.78) มือหลักถือธนูที่ใช้ได้อยู่ · ห้องตั้งทุกครั้งที่ของที่สวมเปลี่ยน (rooms/gear.ts syncGearBonus) */
  bowWorn = false;

  /**
   * (G5.78 แชมป์) DEX จากเนตรเวหาที่ตัวละครได้ตอนนี้ ค่าเดียวที่ทุกทางอ่าน จึงนับครั้งเดียว:
   * ตัวเลขที่แสดง (snapshot) สูตร Novice (noviceAdded) และหน้าตัวละคร (S2C.growth.sightDex: เพดานลงแต้มและดูผลก่อนกด)
   * ทาง Novice นับเมื่อถือธนูตามคำอธิบายสกิล "เมื่อถือธนู" · ทางเดิมเท่าระดับสกิลเหมือนก่อน G5.78
   */
  get sightDex(): number {
    return this.noviceProfile && !this.bowWorn ? 0 : this.sightRank;
  }

  /**
   * (G5.78 แชมป์) แต้มที่สูตร Novice ใช้: แต้มที่ลงเอง + DEX จากเนตรเวหา (คำอธิบายสกิลสัญญา "DEX +ระดับ" เมื่อถือธนู)
   * อ่าน sightDex ค่าเดียวกับตัวเลขที่แสดง จึงนับครั้งเดียว · ส่วนนี้ทำให้ ATK และดาเมจจริงของ Archer ทาง Novice นับด้วย
   * คิดใหม่ทุกครั้ง ไม่บันทึกเป็นแต้ม · เพดานลงแต้มยังนับเฉพาะแต้มที่ลงเอง · Archer ทางเดิมไม่ใช้สูตรนี้ จึงไม่เปลี่ยน
   */
  noviceAdded(): StatBlock {
    return { ...this.record.statsAdded, agi: this.record.statsAdded.agi + (this.assassinTrial ? this.record.skillsLearned[DAGGERS.instinct.id] ?? 0 : 0), dex: this.record.statsAdded.dex + this.sightDex };
  }

  snapshot(level: number): GrowthSnapshot {
    this.refreshNoviceMp(level);
    const result = growthSnapshot({ level, jobId: this.jobId, jobLevel: this.jobLevel, jobExp: this.jobExp, mp: this.mp, maxMp: this.maxMp, record: this.record, combatLive: this.combatLive });
    if (gearEffectsOn()) result.stats = equippedStats(this);
    result.combat = seatCombatStats(this, level);
    if (this.noviceProfile) {
      const job = noviceClassOf(this.jobId);
      result.jobId = job;
      // (G7.108) สเตตัสที่แสดงรวมส่วนจากอุปกรณ์เหมือนทาง Warrior · เพดานลงแต้มยังนับเฉพาะแต้มที่ลง (allocateNovice)
      const shown = noviceStats(this.record.statsAdded, job);
      for (const id of STAT_IDS) shown[id] += this.worn.stats[id];
      result.stats = shown;
      result.statPoints = novicePointsLeft(level, this.record.statsAdded);
    }
    if (this.assassinTrial) {
      result.skillRanks = skillRanksOf(this.record.skillsLearned, ASSASSIN_SKILL_BOOK.values());
      if (this.noviceProfile || !gearEffectsOn()) result.stats.agi+=result.skillRanks[DAGGERS.instinct.id]??0;
      result.combat.critPct=Math.min(100,result.combat.critPct+critPoints(result.skillRanks[DAGGERS.critical.id]??0));
      result.skillPoints = skillPointsLeft(this.jobLevel, this.record.skillsLearned, this.classPoints, this.jobId);
    }
    else if (this.archerTrial) {
      // Derived every snapshot. Never persist the passive as an allocated stat.
      const sight = this.sightDex;
      result.stats.dex += sight;
      if (this.noviceProfile) result.sightDex = sight;
      result.skillRanks = skillRanksOf(this.record.skillsLearned, ARCHER_SKILL_BOOK.values());
      result.skillPoints = skillPointsLeft(this.jobLevel, archerLearned(this.record.skillsLearned), this.classPoints, this.jobId);
    }
    else if (this.mageSkills) {
      const learned=mageLearned(this.record.skillsLearned);
      result.skillRanks = skillRanksOf(learned, MAGE_SKILL_BOOK.values());
      result.skillPoints=skillPointsLeft(this.jobLevel,learned,this.classPoints+this.mageBonusPoints,this.jobId);
    }
    if (this.mageSkillTesting) {
      result.mageSkillReset=true;
    }
    // (G5.81) ผัง Novice: ระดับและแต้มของสกิล Novice เท่านั้น · แต้ม Warrior ที่เคยลงก่อน G5.81 ไม่นับ (ได้คืนครบ ไม่เขียนเซฟ)
    if (this.noviceTree) {
      result.skillRanks = skillRanksOf(this.record.skillsLearned, NOVICE_SKILLS);
      result.skillPoints = noviceSkillPointsLeft(this.jobLevel, this.record.skillsLearned);
    }
    result.skillTree = this.assassinTrial ? "assassin" : this.noviceTree ? "novice" : this.archerTrial ? "archer" : this.mageSkills ? "mage" : "warrior";
    if (this.jobId==="soul-binder") {
      result.skillRanks = skillRanksOf(this.record.skillsLearned, SOUL_SKILLS.values());
      result.skillPoints = skillPointsLeft(this.jobLevel, this.record.skillsLearned, this.classPoints, this.jobId);
      delete result.skillTree;
    }
    if (this.clericTrial) {
      result.jobId = "cleric";
      result.skillRanks = this.clericLight ? skillRanksOf(this.record.skillsLearned,(this.clericFull?clericBook:CLERIC_SKILLS).values()) : {};
      result.skillPoints = this.clericLight ? skillPointsLeft(this.jobLevel,this.record.skillsLearned,this.classPoints,this.jobId) : 0;
      delete result.skillTree;
      delete result.mageSkillReset;
    }
    if (skillResetNeedsTicket(level)) result.skillResetNeedsTicket = true;
    return result;
  }

  /** (G4.20 ทีม H) สูตรค่าพลัง G4.20 มีผลกับตัวละครนี้ไหม: สวิตช์เปิด และไม่ใช่ Mage และ Archer ทดลอง */
  get combatLive(): boolean {
    return this.noviceProfile || (combatStatsOn() && !this.trialRanged);
  }

  refreshNoviceMp(level: number): void {
    if(!this.noviceProfile)return;
    const max=noviceCombat(level,noviceClassOf(this.jobId),this.record.statsAdded,this.noviceGear()).maxMp;
    if (max !== this.maxMp) {
      this.maxMp = max;
      this.mp = Math.min(this.mp, max);
      this.dirty = true;
    }
  }

  /** ทีม ก: ค่าเปลี่ยน (มานา Job EXP) ให้ห้องส่งรอบหน้า */
  markDirty(): void {
    this.dirty = true;
  }

  /** ทีม ก (ขั้น 2): ใช้ผล applyJobExpGain · ตั้ง Job Lv ในสถานะห้องด้วย (ทุกคนเห็น) */
  applyJob(r: JobLevelResult, state: { jobLevel: number }): void {
    this.jobLevel = r.jobLevel;
    this.jobExp = r.jobExp;
    state.jobLevel = r.jobLevel;
    this.dirty = true;
  }

  /** งานลงแต้มที่ค้างทั้งหมด (ไม่ล้ม) ห้องรอก่อนปล่อยตัวละคร */
  settle(): Promise<void> {
    return Promise.allSettled([...this.jobs.values(),this.classWork]).then(() => {});
  }
  settleAllocations(): Promise<void> { return Promise.allSettled([...this.jobs.values()]).then(()=>{}); }
}

/** ส่ง S2C.growth ตอนเข้าห้อง/ต่อใหม่ */
export function sendGrowth(client: Sendable, seat: GrowthSeat, level: number): void {
  seat.dirty = false;
  const growth = seat.snapshot(level);
  if (seat.statsRefunded) growth.statsRefunded = seat.statsRefunded;
  if (seat.skillsRefunded) growth.skillsRefunded = seat.skillsRefunded;
  seat.statsRefunded = seat.skillsRefunded = 0;
  client.send(S2C.growth, growth);
}

/** ทีม ก: เรียกท้ายรอบคำนวณ ส่ง S2C.growth ให้คนที่ค่าเปลี่ยน (ไม่เกินรอบละครั้งต่อคน) */
export function flushGrowth(client: Sendable | undefined, seat: GrowthSeat, level: number): void {
  if (!seat.dirty || !client) return;
  sendGrowth(client, seat, level);
}

export interface GrowthRequestContext {
  playerId: string;
  /** เลเวลตัวละครปัจจุบันบนเซิร์ฟเวอร์ (ใช้คิดแต้มสเตตัส) */
  level: number;
  /** ถือตั๋วย้ายแมพอยู่ = ไม่รับคำขอใหม่ */
  frozen: boolean;
  /** ชื่อห้องสำหรับ log */
  room: string;
}

/** requestId ที่ส่งกลับในคำปฏิเสธ (ตัดไม่เกินความยาวสูงสุด · ว่างหรือไม่ใช่ข้อความ = ไม่ส่งกลับ) */
const requestIdOf = (raw: unknown): string | undefined => {
  const id = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  return typeof id === "string" && id.length > 0 ? id.slice(0, MAX_REQUEST_ID_LENGTH) : undefined;
};

/** (G5.92) Mage ลงแต้มได้เฉพาะสกิลในผัง Mage: มีรหัสอื่นปน = ตอบ unknown-skill แล้วคืน true (ทุ่งและเมืองใช้ตัวเดียวกัน) */
export function refuseForeignMageSkill(client: Sendable, raw: unknown): boolean {
  const request = raw as { requestId?: unknown; ranks?: Record<string, unknown> } | null | undefined;
  if (!request?.ranks || Object.keys(request.ranks).every((id) => MAGE_SKILL_BOOK.has(id))) return false;
  reject(client, requestIdOf(raw), "unknown-skill");
  return true;
}

/** รับ C2S.allocateStats ("stats") หรือ C2S.learnSkills ("skills") แล้วตอบเจ้าของตัวละคร */
export async function handleGrowthRequest(
  kind: "stats" | "skills",
  client: Sendable,
  seat: GrowthSeat,
  raw: unknown,
  ctx: GrowthRequestContext,
): Promise<void> {
  const requestId = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  if (!isRequestId(requestId)) return reject(client, requestIdOf(raw), "bad-request");
  const key = `${kind}:${requestId}`;
  let job = seat.jobs.get(key);
  const first = !job;
  if (!job) {
    if (ctx.frozen) return reject(client, requestId, REJECT_TRANSFERRING);
    const fresh = decideGrowth(kind, seat, raw as Record<string, unknown>, requestId, ctx);
    job = fresh;
    seat.jobs.set(key, fresh);
    if (seat.jobs.size > JOB_MEMORY) seat.jobs.delete(seat.jobs.keys().next().value!);
    // ไม่ผ่านหรือบันทึกพัง = ไม่จำ (ส่งซ้ำแล้วตัดสินใหม่ เหมือนฐานข้อมูลที่จำเฉพาะคำขอที่สำเร็จ)
    const forget = () => {
      if (seat.jobs.get(key) === fresh) seat.jobs.delete(key);
    };
    fresh.then((d) => {
      if (!d.ok) forget();
    }, forget);
  }
  try {
    const decided = await job;
    const growth = seat.snapshot(ctx.level);
    // คำตอบที่สองขึ้นไปของคำขอที่สำเร็จ (ส่งซ้ำ/ต่อใหม่แล้วส่งซ้ำ) บอก repeated เหมือนที่ฐานข้อมูลตอบ
    const repeated = !first && decided.ok ? { repeated: true } : {};
    client.send(decided.type, { ...decided.payload, ...repeated, growth });
    if (first && decided.ok) {
      seat.dirty = false;
      client.send(S2C.growth, growth);
    }
  } catch (err) {
    console.error(`[${ctx.room}] ลงแต้ม${kind === "stats" ? "สเตตัส" : "สกิล"}ไม่สำเร็จ (ระบบบันทึก)`, err);
    reject(client, requestId, "save-error");
  }
}

async function decideGrowth(
  kind: "stats" | "skills",
  seat: GrowthSeat,
  raw: Record<string, unknown>,
  requestId: string,
  ctx: GrowthRequestContext,
): Promise<Decided> {
  const ledger = growthLedger();
  // ค่าตอนได้รับคำขอ (เซิร์ฟเวอร์เป็นคนตัดสิน ไม่ใช้ค่าจากเครื่องผู้เล่น)
  const level = ctx.level;
  const jobLevel = seat.jobLevel;
  if (kind === "stats") {
    const out = await ledger.commitStats({ playerId: ctx.playerId, requestId, decide: (cur) => seat.noviceProfile
      ? allocateNovice(level, noviceClassOf(seat.jobId), cur.statsAdded, raw["add"])
      : decideAllocate(level, cur.statsAdded, raw["add"], openingStats(seat)) });

    seat.record = out.record;
    if (out.repeated) return { type: S2C.allocateStatsResult, ok: true, payload: { requestId, ok: true, added: out.applied, spent: out.spent, repeated: true } };
    const d = out.decision;
    if (!d.ok) return { type: S2C.allocateStatsResult, ok: false, payload: { requestId, ok: false, reason: d.reason, ...(d.stat ? { stat: d.stat } : {}), spent: 0 } };
    return { type: S2C.allocateStatsResult, ok: true, payload: { requestId, ok: true, added: d.added, spent: d.spent } };
  }
  const reset=raw["resetMage"]===true;
  const out=await ledger.commitSkills({playerId:ctx.playerId,requestId,decide:cur=>{
    if (seat.clericTrial) return seat.clericLight && !reset
      ? decideLearn(jobLevel,cur.skillsLearned,raw["ranks"],seat.clericFull?clericBook:CLERIC_SKILLS,seat.classPoints,seat.jobId)
      : {ok:false,reason:"class-locked"};
    if (reset) {
      if (!seat.mageSkillTesting) return {ok:false,reason:"bad-request"};
      const kept=Object.fromEntries(Object.entries(cur.skillsLearned).filter(([id])=>!MAGE_SKILL_BOOK.has(id)));
      return {ok:true,skillsLearned:kept,ranks:skillRanksOf(kept,MAGE_SKILL_BOOK.values()),spent:0};
    }
    if (seat.noviceTree) {
      // (G5.81) Novice ลงแต้มได้เฉพาะสกิล Novice · สกิลอาชีพ = class-locked (ใช้ได้หลังเปลี่ยนอาชีพ)
      const ranks=raw["ranks"];
      const locked=ranks && typeof ranks==="object" && !Array.isArray(ranks) ? Object.keys(ranks).find(isClassSkill) : undefined;
      if (locked) return {ok:false,reason:"class-locked",skillId:locked};
      return decideLearn(jobLevel,noviceLearned(cur.skillsLearned),ranks,NOVICE_SKILL_BOOK);
    }
    if (seat.jobId==="soul-binder") return decideLearn(jobLevel, cur.skillsLearned, raw["ranks"], SOUL_SKILLS, seat.classPoints, seat.jobId);
    if (seat.assassinTrial) return decideLearn(jobLevel, cur.skillsLearned, raw["ranks"], ASSASSIN_SKILL_BOOK, seat.classPoints, seat.jobId);
    return decideLearn(jobLevel,seat.archerTrial ? archerLearned(cur.skillsLearned) : seat.mageSkills ? mageLearned(cur.skillsLearned) : cur.skillsLearned,raw["ranks"],
      seat.archerTrial ? ARCHER_SKILL_BOOK : seat.mageSkills ? MAGE_SKILL_BOOK : undefined,seat.classPoints+seat.mageBonusPoints,seat.jobId);
  }});
  seat.record = out.record;
  if (out.repeated) return { type: S2C.learnSkillsResult, ok: true, payload: { requestId, ok: true, ranks: out.applied, spent: out.spent, repeated: true } };
  const d = out.decision;
  if (!d.ok) return { type: S2C.learnSkillsResult, ok: false, payload: { requestId, ok: false, reason: d.reason, ...(d.skillId ? { skillId: d.skillId } : {}), spent: 0 } };
  return { type: S2C.learnSkillsResult, ok: true, payload: { requestId, ok: true, ranks: d.ranks, spent: d.spent } };
}

function reject(client: Sendable, requestId: string | undefined, reason: string): void {
  const payload: RejectedEvent = { reason };
  if (requestId !== undefined) payload.requestId = requestId;
  client.send(S2C.rejected, payload);
}

// Retired spells and prematurely learned finishers refund their points on read.
export function mageLearned(learned: Readonly<Record<string,number>>) {
  const current:Record<string,number>={};
  for(const skill of MAGE_SKILL_BOOK.values()){
    const rank=Math.min(learned[skill.id]??0,skill.maxRank);
    const gate=skill.pointGate;
    if(rank>0 && (!gate || gate.ids.reduce((n,k)=>n+(current[k]??0),0)>=gate.points)) current[skill.id]=rank;
  }
  return current;
}

// Retired experimental ranks must not consume points. No write on login or on a rejected request.
export function archerLearned(learned: Readonly<Record<string,number>>) {
  const { "archer.stride": retired, ...current } = learned;
  return current;
}
