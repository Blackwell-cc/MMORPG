// คลิกซ้ายที่มอน = วิ่งไปหาแล้วตีจนมันตาย · เจ้าของไฟล์: แชมป์ (ทีมควบคุม) 26 ธ.ค. 2026 · G2.17
//
// ไฟล์นี้ตัดสินอย่างเดียวว่าเฟรมนี้ควร "ตี" "เดินเข้าหา" "เดินต่อ" หรือ "เลิก" · ฉากเป็นคนเดิน (ตัวเดินตามคลิกตัวเดิม) และส่งคำขอตี
// เซิร์ฟเวอร์ยังตรวจระยะ เป้า และดาเมจเองทุกครั้ง
import { fieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { warriorII } from "@upclass/shared/data/warrior-ii.ts";
import type { Vec2 } from "./input.ts";

export const CLICK_ATTACK = {
  /** ดาบและ Novice: วิ่งเข้าใกล้เท่านี้แล้วเริ่มตี (ระยะตีของเซิร์ฟเวอร์ 165 เผื่อตัวที่เซิร์ฟเวอร์เห็นช้ากว่าราว 10–30) */
  meleeNear: warriorII?.near ?? 118,
  /** ดาบและ Novice: ตีอยู่แล้วมอนถอยห่างเกินนี้จึงวิ่งตาม */
  meleeFar: warriorII ? warriorII.near + 17 : 150,
  /** ธนูและเวท: วิ่งจนอยู่ในระยะยิงลึกเท่านี้แล้วยิง (ตีต่อได้จนสุดระยะยิง) */
  rangedInside: 30,
  /** เดินไม่ถึงหรือติด: ลองใหม่ห่างกันเท่านี้ ไม่เกินจำนวนครั้งนี้ แล้วเลิก */
  retryMs: 400,
  /** พ้นของบังแล้ววิ่งต่ออีกเท่านี้ก่อนยิง (ms) ไม่ให้เซิร์ฟเวอร์ตอบว่ายังมีของบัง */
  clearMs: 200,
  maxTries: 4,
  /** คลิกห่างกลางตัวมอน (สูงจากเท้า 33) ไม่เกินนี้ = คลิกที่มอน (เท่าที่ธนูและเวทใช้อยู่เดิม) */
  pickPx: 54,
  /** คลิกที่เท้ามอนก็นับ */
  footPx: 40,
  /** (G2.28) นิ้ว: วงแตะบนจออย่างน้อยเท่านี้ (px CSS) แม้ซูมออก */
  fingerPx: 30,
} as const;

/** (G2.28) มือถือซูมออกแล้วมอนตัวเล็กลง: ขยายวงแตะให้นิ้วกดโดนง่าย · scale = สเกลกล้องตอนนี้ */
export const fingerGrow = (scale: number): number => Math.max(1, CLICK_ATTACK.fingerPx / (CLICK_ATTACK.pickPx * scale));

/** (G12.35) คลิกโดนตัวบอสไหม: ขนาดจากทะเบียนบอสกลาง (รหัสบอสในห้อง = รหัสชนิด) */
export function onBossBody(id: string, dx: number, dy: number): boolean {
  const body = fieldBoss(id)?.body;
  return !!body && Math.hypot(dx / body.rx, (dy - body.up) / body.ry) < 1;
}
/** มอนที่อยู่ใต้เมาส์ (ใกล้ที่สุด) · ไม่มี = คลิกพื้นว่าง */
export function monsterUnder(mouse: Vec2, monsters: Iterable<{ id: string; x: number; y: number; alive: boolean }>, grow = 1): string | undefined {
  let best: string | undefined;
  let bestD = Infinity;
  for (const m of monsters) {
    if (!m.alive) continue;
    const foot = Math.hypot(m.x - mouse.x, m.y - mouse.y);
    const body = Math.hypot(m.x - mouse.x, (m.y - 33 - mouse.y) * 0.88);
    if (body >= CLICK_ATTACK.pickPx * grow && foot > CLICK_ATTACK.footPx * grow
        && !onBossBody(m.id, m.x - mouse.x, m.y - mouse.y)) continue;
    const d = Math.min(foot, body);
    if (d < bestD || (d === bestD && best !== undefined && m.id < best)) {
      best = m.id;
      bestD = d;
    }
  }
  return best;
}

export interface ChaseView {
  now: number;
  /** ระยะตัวเราถึงมอน */
  distance: number;
  /** ธนูและเวท = ระยะยิงตอนนี้ · ไม่ใส่ = ตีประชิด */
  range?: number;
  /** ระยะเริ่มฟันของอาวุธระยะสั้น */
  approach?: number;
  /** (G12.26) วิ่งจนลึกจากสุดระยะเท่านี้แล้วยิง · ไม่ใส่ = rangedInside */
  inside?: number;
  /** เห็นมอนตรง ๆ (ไม่มีของบังหรือลำธารคั่น) */
  clear: boolean;
  /** ตัวเดินที่เราสั่งไปหามอนตัวนี้ยังเดินอยู่ */
  walking: boolean;
}

/** attack = อยู่ในระยะ หยุดเดินแล้วตี · walk = สั่งเดินไปหา · wait = รอ (กำลังเดิน หรือรอลองใหม่) · give-up = ไปไม่ถึง */
export type ChaseStep = "attack" | "walk" | "wait" | "give-up";

/** มอนที่คลิกซ้ายไว้ (ครั้งละตัว) */
export class ClickAttack {
  private id: string | undefined;
  /** อยู่ในระยะแล้ว (มอนขยับนิดเดียวไม่ต้องวิ่งใหม่) */
  private inRange = false;
  /** วิ่งผ่านจุดที่ยังมีของบังอยู่ล่าสุดเมื่อไร (เซิร์ฟเวอร์เห็นเราช้ากว่าภาพเล็กน้อย พ้นมุมแล้วยังต้องวิ่งต่ออีกนิดก่อนยิง) */
  private blockedAt = Number.NEGATIVE_INFINITY;
  private tries = 0;
  private retryAt = 0;

  get target(): string | undefined {
    return this.id;
  }

  /** คลิกมอน (ตัวเดิมซ้ำ = เริ่มนับการลองเดินใหม่ ไม่หยุดตี) */
  set(id: string): void {
    if (this.id !== id) this.inRange = false;
    this.id = id;
    this.blockedAt = Number.NEGATIVE_INFINITY;
    this.tries = 0;
    this.retryAt = 0;
  }

  /** เลิก: มอนตาย คลิกที่อื่น WASD คลิกขวา นำทาง AUTO ล้ม ย้ายแมพ · คืน true ถ้ามีเป้าอยู่ */
  clear(): boolean {
    const had = this.id !== undefined;
    this.id = undefined;
    this.inRange = false;
    return had;
  }

  step(v: ChaseView): ChaseStep {
    const far = v.range ?? CLICK_ATTACK.meleeFar;
    const near = v.approach ?? (v.range !== undefined ? v.range - (v.inside ?? CLICK_ATTACK.rangedInside) : CLICK_ATTACK.meleeNear);
    if (!v.clear) this.blockedAt = v.now;
    const open = v.clear && (!v.walking || v.now - this.blockedAt >= CLICK_ATTACK.clearMs);
    this.inRange = open && v.distance <= (this.inRange ? far : near);
    if (this.inRange) {
      this.tries = 0;
      this.retryAt = 0;
      return "attack";
    }
    if (v.walking || v.now < this.retryAt) return "wait";
    if (this.tries >= CLICK_ATTACK.maxTries) return "give-up";
    this.tries++;
    this.retryAt = v.now + CLICK_ATTACK.retryMs;
    return "walk";
  }
}
