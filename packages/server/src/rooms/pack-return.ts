// (G6.106 แชมป์ · เจ้าของสั่ง 26 ธ.ค. 2026 จากผู้เล่นเบต้า) มอนฝูงเดียวกันกลับมาพร้อมกันหลังตายหมดฝูง
// ก่อนแก้: แต่ละตัวเกิดใหม่เองหลังตาย 4 วินาที ตีฝูงยังไม่หมดตัวแรกก็กลับมาแล้ว AUTO จึงยืนที่เดิมได้ตลอด
// วัดด้วยห้องจริงจำลอง (AUTO 2 นาที · สัดส่วนเวลาที่ตัวละครยังอยู่ไม่ไกลจากที่เดิมเมื่อ 10 วินาทีก่อน)
//   ทุ่งใบอ่อน Novice Lv 8:   เกิดเดี่ยว 4 วิ 56% · เกิดเดี่ยว 7 วิ 59% · พร้อมฝูง 7 วิ 14%
//   ป่าโพรงไม้ Warrior Lv 17: เกิดเดี่ยว 4 วิ 43% · เกิดเดี่ยว 7 วิ 36% · พร้อมฝูง 7 วิ 15%
// (G6.156 31 ธ.ค.) เวลาเกิดใหม่ 20 วินาที · ระหว่างที่ยังมีคนสู้กับฝูงนี้ ตัวที่ตายไม่กลับมา
// ยืดเวลาอย่างเดียวไม่ช่วย ต้องรอทั้งฝูง · เวลาหลังตัวสุดท้ายตาย = respawnMs ของมอน
import type { Point } from "@upclass/shared/rules/geometry.ts";

export const PACK_RETURN = {
  /** จุดเกิดที่ห่างกันไม่เกินนี้ต่อกันเป็นฝูงเดียว · วัดทุกแมพ 26 ธ.ค.: ในฝูงห่างกันไม่เกิน 128 คนละฝูงใกล้สุด 189 */
  link: 150,
  /** มีเพื่อนในฝูงรอดอยู่ (ผู้เล่นตีไม่หมดแล้วเดินไป) ตัวที่ตายรอไม่เกินนี้ */
  capMs: 45_000,
} as const;

/** ข้อมูลที่ใช้ตัดสินของมอนหนึ่งตัว (MonsterBrain) */
export interface PackMember {
  readonly site: Point;
  readonly def: { readonly loose?: true; readonly respawnMs: number };
  readonly alive: boolean;
  /** เวลาที่ตายครั้งล่าสุด */
  readonly diedAt: number;
  /** (G6.156) คนที่มอนตัวนี้กำลังสู้ด้วย */
  readonly targetSession?: string | null;
}

/** แบ่งมอนเป็นฝูงตามจุดเกิดที่อยู่ติดกัน · ตัวเดี่ยวและคู่ (def.loose) ไม่อยู่ฝูงไหน เกิดใหม่เองตามเดิม */
export function packsOf<T extends PackMember>(members: Iterable<T>): T[][] {
  const left = [...members].filter((m) => !m.def.loose);
  const packs: T[][] = [];
  while (left.length > 0) {
    const pack = [left.pop()!];
    for (let i = 0; i < pack.length; i++) {
      for (let j = left.length - 1; j >= 0; j--) {
        const a = pack[i]!.site, b = left[j]!.site;
        if (Math.hypot(a.x - b.x, a.y - b.y) <= PACK_RETURN.link) pack.push(left.splice(j, 1)[0]!);
      }
    }
    packs.push(pack);
  }
  return packs;
}

/** ตัวที่ตายแล้วกลับมาได้หรือยัง: ทั้งฝูงตายและผ่าน respawnMs หลังตัวสุดท้าย หรือรอเพื่อนที่ยังรอดครบ capMs แล้ว */
export function packMayReturn(self: PackMember, pack: readonly PackMember[], now: number): boolean {
  // (G6.156) ยังมีคนสู้กับฝูงนี้อยู่ ตัวที่ตายแล้วไม่โผล่มาแทรก
  if (pack.some((m) => m.alive && m.targetSession != null)) return false;
  if (now - self.diedAt >= PACK_RETURN.capMs) return true;
  let last = self.diedAt;
  for (const m of pack) {
    if (m.alive) return false;
    last = Math.max(last, m.diedAt);
  }
  return now >= last + self.def.respawnMs;
}
