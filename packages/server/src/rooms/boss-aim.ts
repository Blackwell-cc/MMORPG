// (G6.155 แชมป์ 31 ธ.ค. 2026) ลูกหลงไม่ลากคนล่ามอนทั่วไปเข้าศึกบอส
// ตั้งใจตี = เป้าของท่าคือบอส (คลิก ล็อก หรือ AUTO) หรือสกิลที่ไม่มีเป้าและเล็งลงบนตัวบอส (ตีปกติต้องมีเป้าเสมอ)
// ตีบอสเข้าโดยตั้งใจแล้ว ท่าวงกว้างหลังจากนั้นนับตามปกติ จนบอสรีเซ็ตหรือเดินออกจากลาน (OakBrain.meant)
// ลูกหลง: บอสไม่อยู่ในรายชื่อตัวที่ท่าเลือกโดน จึงไม่กินโควตา ไม่บังลูกธนู ไม่มีตัวเลข และไม่ปลุกบอส
import type { AttackMessage } from "@upclass/shared";
import { onBossBody } from "@upclass/shared/data/field-bosses.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { distance, type Point } from "@upclass/shared/rules/geometry.ts";
import type { MonsterBrain } from "./monsters.ts";
import type { OakBrain } from "./oakheart.ts";

/** ท่าที่เล็งบอสไว้ยังนับได้นานเท่านี้หลังเริ่มท่า (ลูกที่ยังบินอยู่ ฝน พื้นเวท) */
const AIM_MS = 5000;

export type Foes = { get(id: string): MonsterBrain | undefined; values(): Iterable<MonsterBrain> };

export class BossAim {
  private readonly aims = new Map<string, { playerId: string; bossId: string; until: number }>();

  /** ท่าเริ่ม: จดไว้ถ้าเล็งบอส · ท่ารอบตัว (เล็งที่ตัวเอง) ไม่ใช่การเล็งบอส */
  start(actionId: string, playerId: string, me: Point, msg: AttackMessage, boss: OakBrain | undefined, now: number) {
    if (!boss?.alive) return;
    const aim = { x: msg.aimX, y: msg.aimY };
    const meant = msg.targetId ? msg.targetId === boss.id
      : msg.kind === "skill" && distance(aim, me) > 2 * PLAYER.bodyRadius && onBossBody(boss.def.typeId, boss.state.x - aim.x, boss.state.y - aim.y);
    if (meant) this.aims.set(actionId, { playerId, bossId:boss.id, until: now + AIM_MS });
  }

  /** การโดนนี้นับกับบอสไหม */
  counts(boss: OakBrain, playerId: string, actionId: string): boolean {
    const aim=this.aims.get(actionId);
    return boss.meant.has(playerId) || (aim?.playerId===playerId && aim.bossId===boss.id);
  }

  /** มอนที่ท่าของคนนี้เลือกโดนได้ · ถามบอสตรง ๆ ด้วยรหัส (เป้าของท่า) ได้เสมอ */
  foes(all: ReadonlyMap<string, MonsterBrain>, boss: OakBrain | undefined, playerId: string, mini?:OakBrain): Foes {
    if (!boss && !mini) return all;
    const skip=(b:OakBrain|undefined)=>{
      if(!b || b.meant.has(playerId))return false;
      for(const a of this.aims.values())if(a.playerId===playerId && a.bossId===b.id)return false;
      return true;
    };
    const omitMain=skip(boss), omitMini=skip(mini);
    if(!omitMain && !omitMini)return all;
    return {get:id=>all.get(id),values:()=>[...all.values()].filter(m=>
      !(omitMain && m===boss) && !(omitMini && m===mini))};
  }

  /** ทุกรอบ: ทิ้งท่าที่หมดเวลา และลืมคนที่ออกจากลานหรือออกจากห้อง */
  tick(now: number, boss: OakBrain | undefined, inArena: (playerId: string) => boolean) {
    for (const [id, a] of this.aims) if (a.until <= now) this.aims.delete(id);
    if (boss) for (const id of boss.meant) if (!inArena(id)) boss.meant.delete(id);
  }
}
