// (G12.35 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) AUTO กับบอสทุ่ง: บอสอยู่ในรายการมอนที่ติ๊กได้ ติ๊กไว้ตั้งแต่แรก
//   ติ๊กอยู่    = ล่าเหมือนมอนอื่น (auto-hunt.ts)
//   เอาติ๊กออก = ไม่ตี · บอสตีเราแล้วเดินออกจากลานก่อน แล้วล่าต่อนอกลาน (BossAway)
// กระเป๋าเต็มหรือเหตุหยุดอื่นกลางบอส: เดินออกจากลานก่อนแล้วค่อยหยุด ไม่ว่าติ๊กหรือไม่
// ตัวไหนเป็นบอส ลานอยู่ไหน อ่านจากทะเบียนกลาง shared/data/field-bosses.ts
import { BOSS_ARENA, fieldBoss, isFieldBoss } from "@upclass/shared/data/field-bosses.ts";

export { BOSS_ARENA, isFieldBoss };
type Point = { x: number; y: number };
type Seen = Point & { id: string; typeId: string; hp: number; maxHp: number; mode?: string };
/** เดินออกไปถึงระยะนี้ และไม่ล่าในระยะนี้จนบอสสงบ */
export const BOSS_CLEAR = BOSS_ARENA + 90;
/** มองไม่เห็นบอสแล้ว เลี่ยงลานต่ออีกเท่านี้ */
export const BOSS_AWAY_MS = 60_000;
export const BOSS_AWAY_ID = "boss-away";

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** ลานของบอสตัวนี้: จุดที่ใกล้ตัวบอสที่สุด */
export const bossHome = (b: Point & { typeId: string }): Point => [...(fieldBoss(b.typeId)?.homes ?? [])].sort((p, q) => dist(p, b) - dist(q, b))[0] ?? { x: b.x, y: b.y };

/** ลานที่ต้องเลี่ยง: เริ่มเมื่อบอสตีเรา จบเมื่อบอสตาย กลับมาเลือดเต็มและสงบ หรือไม่เห็นนานพอ */
export class BossAway {
  home: Point | undefined;
  goal: Point | undefined;
  private id = "";
  private seenAt = 0;
  private failed: Point[] = [];
  clear(): void { this.home = this.goal = undefined; this.failed = []; }
  update(bosses: readonly Seen[], hitsUs: (id: string) => boolean, now: number): void {
    const foe = bosses.find((b) => b.hp > 0 && b.mode !== "dead" && hitsUs(b.id));
    if (foe) {
      if (!this.home || this.id !== foe.id) { this.clear(); this.home = bossHome(foe); this.id = foe.id; }
      this.seenAt = now;
      return;
    }
    if (!this.home) return;
    const b = bosses.find((m) => m.id === this.id);
    if (b && (b.hp <= 0 || b.mode === "dead" || (b.mode === "idle" && b.hp >= b.maxHp))) this.clear();
    else if (b) this.seenAt = now;
    else if (now - this.seenAt > BOSS_AWAY_MS) this.clear();
  }
  /** จุดที่ต้องเดินไปตอนนี้ · undefined = อยู่นอกลานแล้ว หรือไม่มีทางออก · ok = ยืนได้และไม่ใกล้ประตู · straight = เดินตรงถึง */
  step(me: Point, ok: (p: Point) => boolean, straight: (p: Point) => boolean): Point | undefined {
    const home = this.home;
    if (!home || dist(me, home) >= BOSS_CLEAR - 25) return undefined;
    if (this.goal) return this.goal;
    const ring = Array.from({ length: 32 }, (_, i) => ({ x: home.x + BOSS_CLEAR * Math.cos(i * Math.PI / 16), y: home.y + BOSS_CLEAR * Math.sin(i * Math.PI / 16) }))
      .filter((p) => ok(p) && !this.failed.some((f) => dist(f, p) < 1)).sort((a, b) => dist(me, a) - dist(me, b));
    return this.goal = ring.find(straight) ?? ring[0];
  }
  /** เดินไปจุดนี้ไม่ได้: ลองจุดถัดไป */
  fail(): void { if (this.goal) this.failed.push(this.goal); this.goal = undefined; }
  /** อยู่ในลานที่กำลังเลี่ยงไหม */
  inside(p: Point): boolean { return !!this.home && dist(p, this.home) < BOSS_CLEAR; }
}
