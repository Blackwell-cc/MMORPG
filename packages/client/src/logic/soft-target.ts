// (G6.165 แชมป์ 31 ธ.ค. 2026) เล่นเอง: กดสกิลโดยไม่ได้เลือกเป้า หน้าจอเลือกมอนทั่วไปก่อนบอส
// เซิร์ฟเวอร์ถือว่าท่าที่มีบอสเป็นเป้า = ตั้งใจตี (G6.155) หน้าจอจึงต้องไม่เลือกบอสให้เองตอนล่ามอนอยู่ข้างบอส
// เลือกบอสเมื่อ: คลิกหรือล็อกบอสไว้ · กำลังสู้กับบอสอยู่ · ไม่มีมอนอื่นในระยะของท่านั้น
// AUTO ไม่ผ่านกติกานี้ (เลือกเป้าเองใน auto-hunt.ts) · ตัวไหนเป็นบอสดูจากทะเบียน shared/data/field-bosses.ts
import { DAGGERS, KNIFE_MOVES, SHADOW_REACH } from "@upclass/shared/data/assassin.ts";
import { BOSS_ARENA, isFieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { moveForClass } from "@upclass/shared/data/novice-skills.ts";
import { SHIELD_ADVANCE, WARRIOR_BASH } from "@upclass/shared/data/warrior.ts";
import { gustTarget } from "@upclass/shared/rules/assassin.ts";
import { pickNearestInReach, skillReach } from "@upclass/shared/rules/combat.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { bossHome } from "./auto-boss.ts";
import { clearTarget } from "./clear-target.ts";
import type { TargetCandidate } from "./targeting.ts";
import { facesNearest } from "./warrior-skills.ts";

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export type BossView = Point & { typeId: string; hp: number; maxHp: number };

/** บอสที่เรากำลังสู้: ตีเข้าแล้ว จนบอสล้ม รีเซ็ต (เลือดกลับมาเต็ม) หรือเราออกจากลาน · ช่วงเดียวกับที่เซิร์ฟเวอร์นับ (server/rooms/boss-aim.ts) */
export class BossFight {
  private readonly on = new Map<string, { home: Point; hurt: boolean }>();
  has(id: string): boolean { return this.on.has(id); }
  clear(): void { this.on.clear(); }
  /** ท่าของเราโดนมอนตัวนี้ (ไม่ใช่บอส = ไม่จำ) */
  hit(id: string, m: BossView | undefined): void {
    if (m && isFieldBoss(m.typeId) && !this.on.has(id)) this.on.set(id, { home: bossHome(m), hurt: false });
  }
  update(me: Point | undefined, view: (id: string) => BossView | undefined): void {
    for (const [id, f] of this.on) {
      const m = view(id);
      if (m && m.hp < m.maxHp) f.hurt = true;
      if (!m || m.hp <= 0 || (f.hurt && m.hp >= m.maxHp) || (me && far(me, f.home) > BOSS_ARENA)) this.on.delete(id);
    }
  }
}

/** มอนในระยะที่หน้าจอเลือกให้เองได้ · apart = บอสที่ผู้เล่นไม่ได้เลือกและไม่ได้สู้อยู่ ใช้เมื่อไม่มีตัวอื่นเท่านั้น */
export function ordinaryFirst<T extends { id: string }>(inReach: readonly T[], apart: (id: string) => boolean): readonly T[] {
  const others = inReach.filter((t) => !apart(t.id));
  return others.length ? others : inReach;
}

/** เวทและธนู: ตัวที่เลือกไว้ แล้วใกล้สุดที่ยิงถึง (clearTarget) */
export function shotTarget<T extends TargetCandidate>(me: Point, all: Iterable<T>, range: number, clear: (t: T) => boolean, apart: (id: string) => boolean, wanted?: string) {
  return clearTarget(me, ordinaryFirst([...all].filter((t) => t.alive && far(me, t) <= range), apart), clear, wanted);
}

/** ใกล้ตัวที่สุดภายใน within · reach = ระยะของท่า: มีมอนทั่วไปในระยะนี้ = ไม่เอาบอส */
export function nearestFirst(me: Point, all: Iterable<TargetCandidate>, within: number, apart: (id: string) => boolean, reach = within): TargetCandidate | undefined {
  const seen = [...all].filter((t) => t.alive && far(me, t) <= within).sort((a, b) => far(me, a) - far(me, b));
  const near = seen.filter((t) => far(me, t) <= reach);
  return ordinaryFirst(near.length ? near : seen, apart)[0];
}

export interface SwordPick {
  me: Point;
  skillId: string;
  novice: boolean;
  all: Iterable<TargetCandidate>;
  /** มอนใต้เมาส์ */
  pointed: string | undefined;
  /** มอนที่คลิกไว้และยังไม่ตาย */
  lock: string | undefined;
  /** ตัวที่เพิ่งตี (กระแทกโล่) */
  current: string | undefined;
  sight: (t: Point) => boolean;
  apart: (id: string) => boolean;
  /** บอสที่คลิกไว้ได้ก่อนตัวใกล้สุด */
  lockedBoss: string | undefined;
}

/** เป้าของสกิล Novice Warrior Assassin · undefined = ไม่มีในระยะ หรือท่าที่ไปทางเล็งเสมอ */
export function swordTarget(v: SwordPick): string | undefined {
  const { me, skillId } = v;
  const move = moveForClass(getMove(skillId), v.novice);
  const within = (reach: number, keep?: string) => ordinaryFirst([...v.all].filter((t) => t.alive && far(me, t) <= reach), (id) => id !== keep && v.apart(id));
  const alive = (list: readonly TargetCandidate[]) => list.map((t) => ({ ...t, hp: 1 }));
  if (skillId === DAGGERS.mist.id) return v.pointed ?? v.lock;
  if (skillId === DAGGERS.maze.id || skillId === DAGGERS.lunge.id) {
    const lunge = skillId === DAGGERS.lunge.id;
    if (lunge && v.lock) return v.lock;
    const reach = lunge ? SHADOW_REACH : skillReach(move!);
    const wanted = v.pointed ?? v.lock;
    return pickNearestInReach(me, alive(within(reach, wanted)).filter(v.sight), reach, wanted)?.id;
  }
  if (!move || !facesNearest(move)) return undefined;
  const bash = skillId === WARRIOR_BASH.moveId;
  const reach = skillReach(move) + (bash ? SHIELD_ADVANCE.distance : 0);
  const list = alive(within(reach));
  const knife = KNIFE_MOVES.get(skillId);
  if (knife?.spread) {
    const visible = list.filter(v.sight);
    return (visible.find((t) => t.id === v.lockedBoss) ?? gustTarget(me, visible, reach, knife.spread, knife.cap, skillId === DAGGERS.gust.id))?.id;
  }
  return pickNearestInReach(me, list, reach, v.lockedBoss ?? (bash ? v.current : undefined))?.id;
}
