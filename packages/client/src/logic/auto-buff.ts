// (G12.23 แชมป์ ทีม G 26 ธ.ค. 2026) เจ้าของสั่ง: สกิลบัฟเลือกใส่ช่อง AUTO ได้
// กติกาว่า AUTO ร่ายบัฟเมื่อไร (ไม่มีหน้าเว็บ ทดสอบด้วย node ได้) · เซิร์ฟเวอร์ตัดสินผล มานา และคูลดาวน์เหมือนกดเอง
// ร่ายเมื่อ: เรียนแล้ว อยู่บนแถบลัดและติ๊กไว้ · บัฟหมดหรือใกล้หมด · คูลดาวน์หมด · มานาพอ · กำลังสู้ (ไม่เปลืองมานาตอนเดิน)
import { BURST, ROOTS, ROOT_GUARD, WING } from "@upclass/shared/data/archer.ts";
import { bonusTier, WARRIOR_BONUS_RULES } from "@upclass/shared/data/warrior-bonuses.ts";
import { noviceSkillEffect } from "@upclass/shared/data/novice-skills.ts";
import { NOVICE_BREATH } from "@upclass/shared/rules/novice-skills.ts";
import { DAGGERS } from "@upclass/shared/data/assassin.ts";
import { HEAL_SKILLS } from "@upclass/shared/data/class-books.ts";
import { radius as CLERIC_RADIUS } from "@upclass/shared/data/cleric-plan.ts";
import { PARTY_BUFF_REACH } from "@upclass/shared/data/party.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { skillDef } from "./auto-hunt.ts";

/** เหลือเวลาไม่เกินเท่านี้ = ต่ออายุได้แล้ว */
export const BUFF_RENEW_MS = 800;
/** มอนที่กำลังสู้หรือกำลังเดินไปหาห่างไม่เกินนี้ (หน่วยโลก) = กำลังสู้ */
export const BUFF_FIGHT = 700;
/** ส่งขอร่ายแล้ว ไม่ขอซ้ำจนกว่าจะเกินเท่านี้ (รอเซิร์ฟเวอร์ตอบ) */
export const BUFF_ASK_MS = 1500;
/** เวลาบัฟที่ห้องไม่ได้ส่งมาในสถานะ (FieldRoom: ธงชัยนักรบ) · auto-buff.test.ts ตรวจว่าตรงกับเซิร์ฟเวอร์ */
export const VALOR_BUFF_MS = 10_000;
const VALOR = "warrior.valor";
/** (G5.128) โล่และวิหารของ Cleric (rooms/cleric-light.ts) · auto-buff.test.ts ตรวจว่าตรงกับเซิร์ฟเวอร์ */
export const CLERIC_BUFF_MS: Readonly<Record<string, number>> = { "cleric.shield": 8000, "cleric.temple": 6000 };
/** (G5.128) พรแห่งวารีรับเพื่อนไกลได้เท่านี้ (เซิร์ฟเวอร์ recipient) */
export const BLESSING_REACH = PARTY_BUFF_REACH;
/** (G12.45) เพื่อนเจ็บที่ฮีลไม่ถึงหรือมีของบัง: เดินไปหาได้ไกลเท่านี้ */
export const HEAL_WALK = 800;
/** (G12.45) รหัสปลายทางที่ AUTO เดินไปฮีล */
export const HEAL_WALK_ID = "heal:";
const BLESSING = "cleric.blessing";
const TIDE = "cleric.tide";
const TEMPLE = "cleric.temple";

type Me = { hp: number; maxHp: number; guardUntil?: number | undefined; wingUntil?: number | undefined; burstUntil?: number | undefined; rootShieldUntil?: number | undefined; stepUntil?: number | undefined };

/** เวลาบัฟที่จำเองจากท่าของเราที่เซิร์ฟเวอร์ยืนยัน (ธงชัยนักรบ) และคำขอที่เพิ่งส่ง */
export class BuffClock {
  private readonly until = new Map<string, number>();
  private readonly askedAt = new Map<string, number>();
  /** ท่าของเราที่เซิร์ฟเวอร์เริ่มแล้ว (กดเองหรือ AUTO ร่าย) · เวลาเซิร์ฟเวอร์ */
  acted(e: { moveId: string; resolvesAt: number }, rank = 1): void {
    const ms = e.moveId === VALOR ? (bonusTier(rank) === 2 ? WARRIOR_BONUS_RULES.valor.seconds * 1000 : VALOR_BUFF_MS) : CLERIC_BUFF_MS[e.moveId];
    if (ms !== undefined) this.until.set(e.moveId, e.resolvesAt + ms);
  }
  /** AUTO ส่งขอร่ายแล้ว (เวลาเครื่อง) */
  asked(id: string, now: number): void { this.askedAt.set(id, now); }
  waiting(id: string, now: number): boolean { return now - (this.askedAt.get(id) ?? Number.NEGATIVE_INFINITY) < BUFF_ASK_MS; }
  /** ล้ม หรือเข้าห้องใหม่: เซิร์ฟเวอร์ล้างบัฟแล้ว */
  clear(): void { this.until.clear(); this.askedAt.clear(); }
  /** บัฟนี้เหลืออีกกี่มิลลิวินาที (0 = ไม่มี) */
  left(id: string, me: Me, serverNow: number): number {
    const until = id === "warrior.guard" ? me.guardUntil : id === WING.id ? me.wingUntil : id === BURST.id ? me.burstUntil
      : id === ROOTS.id ? me.rootShieldUntil : id === DAGGERS.step.id ? me.stepUntil : this.until.get(id);
    return Math.max(0, (until ?? 0) - serverNow);
  }
}

export interface BuffScene {
  /** เวลาเครื่อง และเวลาเซิร์ฟเวอร์ */
  now: number;
  serverNow: number;
  me: Me;
  mp: number | undefined;
  rank(id: string): number;
  /** คูลดาวน์หมดแล้วไหม (หน้าเดียวกับแถบลัด) */
  ready(id: string): boolean;
  /** ระยะถึงมอนที่กำลังสู้หรือกำลังเดินไปหา · undefined = ไม่ได้สู้ */
  foe: number | undefined;
  clock: BuffClock;
}

/** บัฟตัวแรก (ตามลำดับบนแถบ) ที่ควรร่ายตอนนี้ · ids = บัฟที่ติ๊ก เรียนแล้ว และอยู่บนแถบ (autoBuffs) */
export function dueBuff(ids: readonly string[], s: BuffScene): string | undefined {
  return ids.find((id) => {
    if (id !== NOVICE_BREATH && HEAL_SKILLS.has(id)) return false; // ฮีลของ Cleric อยู่ที่ dueHeal
    if (!castable(id, s)) return false;
    // พักหายใจลึกฟื้นเลือดทันที: ใช้เมื่อเลือดที่หายไปมากพอ ไม่ฟื้นทิ้ง (เซิร์ฟเวอร์ไม่รับตอนเลือดเต็ม)
    if (id === NOVICE_BREATH) return s.me.maxHp - s.me.hp >= (s.me.maxHp * noviceSkillEffect(id, s.rank(id))) / 100;
    if (s.foe === undefined || s.foe > BUFF_FIGHT) return false;
    // รากโอบกาย: โล่สั้น 4 วินาทีและตรึงมอนใกล้ตัว ใช้เมื่อมอนเข้ามาในระยะตรึง
    if (id === ROOTS.id && s.foe > ROOT_GUARD.radius) return false;
    // (G5.128) วิหารอารักษ์ลดดาเมจรอบจุดที่ร่าย: ใช้เมื่อมอนถึงวงแล้ว หรือเราโดนตีแล้ว ไม่เปิดทิ้งตอนมอนยังอยู่ไกล
    if (id === TEMPLE && s.foe > CLERIC_RADIUS.temple && s.me.hp >= s.me.maxHp) return false;
    return s.clock.left(id, s.me, s.serverNow) <= BUFF_RENEW_MS;
  });
}

/** ร่ายท่านี้ได้ตอนนี้ไหม: ไม่ได้เพิ่งขอไป คูลดาวน์หมด มานาพอ */
function castable(id: string, s: BuffScene): boolean {
  return !s.clock.waiting(id, s.now) && s.ready(id) && s.mp !== undefined && !!skillDef(id) && s.mp >= skillMpCost(id, s.rank(id));
}

/** (G5.128) เพื่อนในปาร์ตี้ที่เห็นอยู่ · away = ระยะจากเรา · clear = ไม่มีของบัง */
export interface Friend { id: string; hp: number; maxHp: number; away: number; clear: boolean }

/**
 * (G5.128 เจ้าของสั่ง 30 ธ.ค. 2026) ฮีลของ Cleric ตอน AUTO: เราหรือเพื่อนในระยะเลือดต่ำกว่า line % (ค่าฮีลในหน้าตั้งค่า AUTO)
 * เจ็บในวงตั้งแต่ 2 คน = มหาธาราศักดิ์สิทธิ์ (ถ้าพร้อม) · นอกนั้นพรแห่งวารีให้คนที่เหลือเลือดน้อยสุด · พรยังไม่พร้อม = มหาธาราแทน
 * เลือดเต็มไม่ร่ายทิ้งแม้ตั้งเส้นไว้สูง · ใช้ได้แม้ไม่ได้สู้อยู่ · ally ไม่มี = ตัวเราเอง
 */
export function dueHeal(ids: readonly string[], s: BuffScene, line: number, team: readonly Friend[] = []): { skill: string; ally?: string } | undefined {
  if (!ids.includes(BLESSING) && !ids.includes(TIDE)) return undefined;
  const hurt = (p: { hp: number; maxHp: number }) => p.hp > 0 && p.hp < p.maxHp && p.hp * 100 < p.maxHp * line;
  const mine = { id: "", hp: s.me.hp, maxHp: s.me.maxHp, away: 0, clear: true };
  const low = [mine, ...team].filter((p) => hurt(p) && p.clear && p.away <= BLESSING_REACH).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
  if (!low.length) return undefined;
  const near = low.filter((p) => p.away <= CLERIC_RADIUS.tide).length;
  const tide = near > 0 && ids.includes(TIDE) && castable(TIDE, s);
  if (tide && near > 1) return { skill: TIDE };
  if (ids.includes(BLESSING) && castable(BLESSING, s)) return low[0]!.id ? { skill: BLESSING, ally: low[0]!.id } : { skill: BLESSING };
  return tide ? { skill: TIDE } : undefined;
}

/**
 * (G12.45) เพื่อนที่เจ็บแต่ฮีลไม่ถึง (ไกลเกินหรือมีสิ่งกีดขวาง): คนที่ควรเดินไปหา = เลือดน้อยที่สุดในระยะ HEAL_WALK
 * เดินเฉพาะเมื่อพรแห่งวารีร่ายได้แล้ว ระหว่างคูลดาวน์หรือมานาไม่พอก็สู้ต่อ · มีใครฮีลถึงอยู่แล้ว dueHeal จัดการก่อน
 */
export function healWalk(ids: readonly string[], s: BuffScene, line: number, team: readonly Friend[]): Friend | undefined {
  if (!ids.includes(BLESSING) || !castable(BLESSING, s)) return undefined;
  return team.filter((p) => p.hp > 0 && p.hp < p.maxHp && p.hp * 100 < p.maxHp * line && p.away <= HEAL_WALK && !(p.clear && p.away <= BLESSING_REACH))
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
}

/** บัฟที่ใช้ทันที ไม่มีท่าร่าย: AUTO ตีต่อในจังหวะเดียวกันได้ (Archer ทั้งสามท่า และพักหายใจลึก) */
export const instantBuff = (id: string): boolean => id === NOVICE_BREATH || id === WING.id || id === BURST.id || id === ROOTS.id;
