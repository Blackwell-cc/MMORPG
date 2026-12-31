// (G12.35 แชมป์ 31 ธ.ค. 2026) AUTO ทำอะไรเมื่อบอสทุ่งตีเรา · รอเจ้าของเลือก สลับด้วยค่าเดียว UPCLASS_AUTO_BOSS ตอนเปิดหรือ build หน้าเกม
//   ไม่ตั้ง = ignore แบบที่ออนไลน์อยู่: AUTO มองไม่เห็นบอส
//   fight  = (ก) ไม่เริ่มตีบอส แต่บอสตีเราแล้วตีกลับ
//   leave  = (ข) ไม่ตีบอสเลย บอสตีเราแล้วเดินออกจากลานก่อน แล้วล่าต่อนอกลาน
// กระเป๋าเต็มหรือเหตุหยุดอื่นกลางบอส (ทั้ง fight และ leave): เดินออกจากลานก่อนแล้วค่อยหยุด ไม่สู้บอสจนจบและไม่หยุดยืนให้ตี
import { GUARDIAN_HOME, GUARDIAN_ID } from "@upclass/shared/data/guardian.ts";
import { OAK_ID } from "@upclass/shared/data/oakheart.ts";
import { QUEEN_HOME, QUEEN_ID } from "@upclass/shared/data/queen.ts";

export type AutoBossMode = "ignore" | "fight" | "leave";
export const autoBossMode = (raw: string | undefined): AutoBossMode => raw === "fight" || raw === "leave" ? raw : "ignore";
export const AUTO_BOSS: AutoBossMode = autoBossMode(process.env.UPCLASS_AUTO_BOSS);

type Point = { x: number; y: number };
type Seen = Point & { id: string; typeId: string; hp: number; maxHp: number; mode?: string };
/** กลางลานของบอสแต่ละตัว · auto-boss.test.ts ตรวจว่าตรงกับเซิร์ฟเวอร์ (rooms/oakheart.ts) */
export const BOSS_HOMES: Readonly<Record<string, readonly Point[]>> = {
  [OAK_ID]: [{ x: 895, y: 1830 }, { x: 1120, y: 2140 }, { x: 1330, y: 1640 }],
  [GUARDIAN_ID]: [GUARDIAN_HOME],
  [QUEEN_ID]: [QUEEN_HOME],
};
export const isFieldBoss = (typeId: string): boolean => typeId in BOSS_HOMES;
/** บอสเล็งคนที่ห่างกลางลานไม่เกินนี้ (เซิร์ฟเวอร์ใช้ 800) */
export const BOSS_ARENA = 800;
/** เดินออกไปถึงระยะนี้ และไม่ล่าในระยะนี้จนบอสสงบ */
export const BOSS_CLEAR = BOSS_ARENA + 90;
/** มองไม่เห็นบอสแล้ว เลี่ยงลานต่ออีกเท่านี้ */
export const BOSS_AWAY_MS = 60_000;
export const BOSS_AWAY_ID = "boss-away";

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** ลานของบอสตัวนี้: จุดที่ใกล้ตัวบอสที่สุด */
export const bossHome = (b: Point & { typeId: string }): Point => [...BOSS_HOMES[b.typeId]!].sort((p, q) => dist(p, b) - dist(q, b))[0]!;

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
