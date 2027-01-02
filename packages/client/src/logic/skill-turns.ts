// (G12.35 G12.36 แชมป์ 31 ธ.ค. 2026) เจ้าของสั่ง: AUTO ต้องใช้สกิลที่ติ๊กไว้ครบทุกท่า
// เดิมท่าแรกที่พร้อมตามช่องได้ใช้เสมอ: มีท่าคูลดาวน์สั้นหลายท่า ท่าท้ายแถวไม่เคยได้คิว
// กติกาเดียวทุกอาชีพ: ท่าที่พร้อมและไม่ได้ใช้นานสุดออกก่อน (เท่ากัน = ตามช่องบนแถบลัด) · นับท่าที่ผู้เล่นกดเองด้วย
// ท่าที่ถึงคิวแล้วแต่มานาไม่พอ: เก็บมานาไว้ให้ท่านั้น ระหว่างนั้นตีธรรมดา ไม่งั้นท่าถูกกินมานาจนท่าแพงไม่ได้ออกเลย
import { HEAL_SKILLS } from "@upclass/shared/data/class-books.ts";
import { trialMageCooldownId } from "@upclass/shared/data/mage-541.ts";
import { REJECT_NO_MP } from "@upclass/shared/rules/mana.ts";
import { skillMoveOf } from "./novice-tree.ts";

/** ห้องปฏิเสธท่าเดิมติดกันเท่านี้ครั้ง = พักท่านั้น SKILL_REST_MS แล้วค่อยลองใหม่ (ระหว่างพักใช้ท่าอื่น) */
export const SKILL_REFUSED = 3;
export const SKILL_REST_MS = 5000;
/** ปฏิเสธเพราะจังหวะ ไม่ใช่เพราะท่านี้ใช้ไม่ได้: ไม่นับ */
const TIMING: ReadonlySet<string> = new Set(["busy", "cooldown", REJECT_NO_MP]);

/** รหัสเดียวกันของท่า: สกิลบนแถบ (novice.slash) กับท่าที่เซิร์ฟเวอร์ยืนยัน (warrior.skill1) */
const keyOf = (id: string) => trialMageCooldownId(skillMoveOf(id));

export class SkillTurns {
  /** ลำดับที่ใช้ครั้งล่าสุด (ไม่ใช่เวลา) */
  private readonly last = new Map<string, number>();
  private count = 0;
  private readonly no = new Map<string, number>();
  private readonly rest = new Map<string, number>();
  private owner: string | undefined;

  /** ห้องและอาชีพตอนนี้ · เปลี่ยน = เริ่มนับใหม่ */
  own(owner: string): void {
    if (owner !== this.owner) this.clear();
    this.owner = owner;
  }

  /** ยิ่งน้อยยิ่งไม่ได้ใช้นาน · 0 = ยังไม่เคยใช้ */
  turn(id: string): number { return this.last.get(keyOf(id)) ?? 0; }

  /** ท่าที่ไม่ได้พักอยู่ ไม่ได้ใช้นานสุดก่อน · เท่ากัน = ลำดับเดิม */
  order<T extends { id: string }>(all: readonly T[], now: number): T[] {
    return all.filter((s) => (this.rest.get(keyOf(s.id)) ?? 0) <= now).sort((a, b) => this.turn(a.id) - this.turn(b.id));
  }

  /** ท่าของเราที่เซิร์ฟเวอร์ยืนยันแล้ว (กดเองหรือ AUTO) */
  acted(moveId: string): void {
    this.no.delete(keyOf(moveId));
    this.last.set(keyOf(moveId), ++this.count);
  }

  /** ห้องไม่รับท่านี้ · reason = เหตุผลจากห้อง */
  refused(id: string, now: number, reason?: string): void {
    if (reason !== undefined && TIMING.has(reason)) return;
    const key = keyOf(id), n = (this.no.get(key) ?? 0) + 1;
    if (n < SKILL_REFUSED) return void this.no.set(key, n);
    this.no.delete(key);
    this.rest.set(key, now + SKILL_REST_MS);
  }

  clear(): void {
    this.last.clear();
    this.no.clear();
    this.rest.clear();
  }
}

export interface TurnScene {
  turns: SkillTurns;
  now: number;
  mp: number | undefined;
  maxMp: number;
  /** เปิดตีธรรมดาอยู่ไหม · ปิด = ไม่เก็บมานา (ไม่ยืนเฉย) */
  basic: boolean;
  cost(id: string): number;
  /** คูลดาวน์หมดแล้ว (ไม่ดูมานา) */
  cooled(id: string): boolean;
}

/** (G15.89) ของที่ท่าต้องจ่ายนอกจากมานา: วิญญาณของ Soul Binder */
export interface Purse {
  have: number;
  cost(id: string): number;
  /** เรียนแล้ว คูลดาวน์หมด และยังไม่มีผลเดิมอยู่ (ไม่ดูว่าจ่ายพอไหม) */
  cooled(id: string): boolean;
}

/**
 * ท่าที่ต้องรอ เพราะจ่ายแล้วจะไม่พอให้ท่าที่ถึงคิว · ids = ทุกท่าที่ติ๊ก (โจมตีและบัฟ)
 * ไม่มีข้อนี้ ท่า 1 ดวงใช้วิญญาณหมดทุกครั้ง ท่า 2–3 ดวงไม่เคยออก · ปิดตีธรรมดา = ไม่เก็บ (ไม่ยืนเฉย)
 */
export function purseHolds(ids: readonly string[], purse: Purse | undefined, s: Pick<TurnScene, "turns" | "now" | "basic">): ReadonlySet<string> {
  const held = new Set<string>();
  if (!purse || !s.basic) return held;
  const paid = s.turns.order(ids.filter((id) => purse.cost(id) > 0).map((id) => ({ id })), s.now).map((t) => t.id);
  const first = paid.find((id) => purse.cooled(id));
  if (first) for (const id of paid) if (id !== first && purse.have - purse.cost(id) < purse.cost(first)) held.add(id);
  return held;
}

/** มานาไม่พอตอนนี้ แต่มานาเต็มถังพอจ่าย */
const mustSave = (id: string, s: TurnScene): boolean => s.mp !== undefined && s.mp < s.cost(id) && s.cost(id) <= s.maxMp;

const cooledInTurn = (ids: readonly string[], s: TurnScene): string[] =>
  s.turns.order(ids.map((id) => ({ id })), s.now).map((t) => t.id).filter((id) => s.cooled(id));
/** ท่าโจมตีที่ถึงคิว (ไม่นับท่าที่แพงกว่ามานาเต็มถัง) */
const nextUp = (ids: readonly string[], s: TurnScene) => cooledInTurn(ids, s).find((id) => s.cost(id) <= s.maxMp);

/**
 * ท่าโจมตีที่ใช้ได้รอบนี้ เรียงตามคิว · ids = ท่าที่ติ๊ก เรียนแล้ว และอยู่บนแถบ (huntingSkills)
 * ว่าง = ตีธรรมดา (ยังไม่มีท่าพร้อม หรือกำลังเก็บมานาให้ท่าที่ถึงคิว)
 */
export function skillsInTurn(ids: readonly string[], s: TurnScene): string[] {
  const first = nextUp(ids, s);
  return s.basic && first && mustSave(first, s) ? [] : cooledInTurn(ids, s).filter((id) => s.mp !== undefined && s.mp >= s.cost(id));
}

/**
 * บัฟที่ร่ายได้รอบนี้: มานาพอทั้งบัฟและท่าโจมตีที่ถึงคิว หรือบัฟไม่ได้ใช้นานกว่าท่านั้น
 * (มานาน้อย บัฟที่ออกถี่เช่นตั้งโล่กินมานาจนท่าโจมตีไม่ได้ออกเลย) · ฮีลร่ายได้เสมอ · ปิดตีธรรมดา = ไม่เก็บมานา
 */
export function buffsInTurn(buffs: readonly string[], ids: readonly string[], s: TurnScene): string[] {
  const first = s.basic && s.mp !== undefined ? nextUp(ids, s) : undefined;
  return buffs.filter((id) => !first || HEAL_SKILLS.has(id) || s.turns.turn(id) <= s.turns.turn(first) || s.mp! >= s.cost(id) + s.cost(first));
}

/**
 * บัฟหรือฮีล (aid) ที่ควรร่ายตอนนี้แต่มานาไม่พอ: หยุดท่าโจมตีไว้ก่อนไหม
 * ฮีล = หยุดเสมอ · บัฟ = เมื่อไม่ได้ใช้นานกว่าท่าโจมตีที่กำลังจะออก
 */
export function saveForAid(aid: string | undefined, attack: string, heal: boolean, s: TurnScene): boolean {
  return !!aid && s.basic && mustSave(aid, s) && (heal || s.turns.turn(aid) <= s.turns.turn(attack));
}
