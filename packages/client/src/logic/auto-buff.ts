import { MAGE_BUFF_DURATION, MAGE_BUFFS } from "@upclass/shared/data/mage-541.ts";
// (G12.23 แชมป์ ทีม G 26 ธ.ค. 2026) เจ้าของสั่ง: สกิลบัฟเลือกใส่ช่อง AUTO ได้
// กติกาว่า AUTO ร่ายบัฟเมื่อไร (ไม่มีหน้าเว็บ ทดสอบด้วย node ได้) · เซิร์ฟเวอร์ตัดสินผล มานา และคูลดาวน์เหมือนกดเอง
// ร่ายเมื่อ: เรียนแล้ว อยู่บนแถบลัดและติ๊กไว้ · บัฟหมดหรือใกล้หมด · คูลดาวน์หมด · มานาพอ · กำลังสู้ (ไม่เปลืองมานาตอนเดิน)
import { BURST, ROOTS, ROOT_GUARD, WING } from "@upclass/shared/data/archer.ts";
import { bonusTier, WARRIOR_BONUS_RULES } from "@upclass/shared/data/warrior-bonuses.ts";
import { noviceSkillEffect } from "@upclass/shared/data/novice-skills.ts";
import { NOVICE_BREATH } from "@upclass/shared/rules/novice-skills.ts";
import { skillDef } from "./auto-hunt.ts";

/** เหลือเวลาไม่เกินเท่านี้ = ต่ออายุได้แล้ว (Mage ร่ายราวครึ่งวินาทีกว่าบัฟจะเริ่ม) */
export const BUFF_RENEW_MS = 800;
/** มอนที่กำลังสู้หรือกำลังเดินไปหาห่างไม่เกินนี้ (หน่วยโลก) = กำลังสู้ */
export const BUFF_FIGHT = 700;
/** ส่งขอร่ายแล้ว ไม่ขอซ้ำจนกว่าจะเกินเท่านี้ (รอเซิร์ฟเวอร์ตอบ) */
export const BUFF_ASK_MS = 1500;
/** เวลาบัฟที่ห้องไม่ได้ส่งมาในสถานะ (FieldRoom: resolveMage541 และธงชัยนักรบ) · auto-buff.test.ts ตรวจว่าตรงกับเซิร์ฟเวอร์ */
export const MAGE_BUFF_MS: Readonly<Record<string,number>>=Object.fromEntries(MAGE_BUFFS.map(id=>[id,MAGE_BUFF_DURATION]));
export const VALOR_BUFF_MS = 10_000;
const VALOR = "warrior.valor";

type Me = { hp: number; maxHp: number; guardUntil?: number | undefined; wingUntil?: number | undefined; burstUntil?: number | undefined; rootShieldUntil?: number | undefined };

/** เวลาบัฟที่จำเองจากท่าของเราที่เซิร์ฟเวอร์ยืนยัน (ธงชัยนักรบ บัฟ Mage) และคำขอที่เพิ่งส่ง */
export class BuffClock {
  private readonly until = new Map<string, number>();
  private readonly askedAt = new Map<string, number>();
  /** ท่าของเราที่เซิร์ฟเวอร์เริ่มแล้ว (กดเองหรือ AUTO ร่าย) · เวลาเซิร์ฟเวอร์ */
  acted(e: { moveId: string; resolvesAt: number }, rank = 1): void {
    const ms = e.moveId === VALOR ? (bonusTier(rank) === 2 ? WARRIOR_BONUS_RULES.valor.seconds * 1000 : VALOR_BUFF_MS) : MAGE_BUFF_MS[e.moveId];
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
      : id === ROOTS.id ? me.rootShieldUntil : this.until.get(id);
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
    if (s.clock.waiting(id, s.now) || !s.ready(id)) return false;
    if (s.mp === undefined || s.mp < (skillDef(id)?.mpCost ?? Number.POSITIVE_INFINITY)) return false;
    // พักหายใจลึกฟื้นเลือดทันที: ใช้เมื่อเลือดที่หายไปมากพอ ไม่ฟื้นทิ้ง (เซิร์ฟเวอร์ไม่รับตอนเลือดเต็ม)
    if (id === NOVICE_BREATH) return s.me.maxHp - s.me.hp >= (s.me.maxHp * noviceSkillEffect(id, s.rank(id))) / 100;
    if (s.foe === undefined || s.foe > BUFF_FIGHT) return false;
    // รากโอบกาย: โล่สั้น 4 วินาทีและตรึงมอนใกล้ตัว ใช้เมื่อมอนเข้ามาในระยะตรึง
    if (id === ROOTS.id && s.foe > ROOT_GUARD.radius) return false;
    return s.clock.left(id, s.me, s.serverNow) <= BUFF_RENEW_MS;
  });
}

/** บัฟที่ใช้ทันที ไม่มีท่าร่าย: AUTO ตีต่อในจังหวะเดียวกันได้ (Archer ทั้งสามท่า และพักหายใจลึก) */
export const instantBuff = (id: string): boolean => id === NOVICE_BREATH || id === WING.id || id === BURST.id || id === ROOTS.id;
