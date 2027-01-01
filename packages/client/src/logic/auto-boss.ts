// (G12.35 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) AUTO กับบอสทุ่ง: บอสอยู่ในรายการมอนที่ติ๊กได้ ติ๊กไว้ตั้งแต่แรก
//   ติ๊กอยู่    = ล่าเหมือนมอนอื่น (auto-hunt.ts)
//   เอาติ๊กออก = ไม่ตี · บอสตีเราแล้วเดินออกจากลานก่อน แล้วล่าต่อนอกลาน (BossAway)
// กระเป๋าเต็มหรือเหตุหยุดอื่นกลางบอส: เดินออกจากลานก่อนแล้วค่อยหยุด ไม่ว่าติ๊กหรือไม่
// ตัวไหนเป็นบอส ลานอยู่ไหน อ่านจากทะเบียนกลาง shared/data/field-bosses.ts
import { BOSS_ARENA, fieldBoss, isFieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";

export { BOSS_ARENA, isFieldBoss };
type Point = { x: number; y: number };
type Seen = Point & { id: string; typeId: string; hp: number; maxHp: number; mode?: string };
/** (G12.40) บอสเลเวลสูงกว่าตัวละครเกินนี้ AUTO ไม่เริ่มตีเอง: บอสบางตัวอยู่ใกล้ประตูหมู่บ้าน ตัวละครใหม่ล้มในไม่กี่วินาที */
export const BOSS_LEVEL_GAP = 3;
/** ชนิดที่ AUTO ล่าตอนเลเวลนี้ · ติ๊กไว้แต่บอสล้วน = ผู้เล่นตั้งใจ ไม่ตัดออก */
export function targetsAtLevel(targets: readonly string[], level: number): string[] {
  const keep = targets.filter((id) => !isFieldBoss(id) || (MONSTER_TYPES[id]?.level ?? 1) - level <= BOSS_LEVEL_GAP);
  return keep.some((id) => !isFieldBoss(id)) ? keep : [...targets];
}
/** เดินออกไปถึงระยะนี้ และไม่ล่าในระยะนี้จนบอสสงบ */
export const BOSS_CLEAR = BOSS_ARENA + 90;
/** มองไม่เห็นบอสแล้ว เลี่ยงลานต่ออีกเท่านี้ */
export const BOSS_AWAY_MS = 60_000;
export const BOSS_AWAY_ID = "boss-away";
/**
 * สู้บอสต้องยืนในลาน: ห้องไม่นับดาเมจจากนอกลาน และไม่มีคนสู้อยู่ในลาน 20 วินาที = บอสกลับกลางลานเลือดเต็ม
 * (บอสพุ่งไปได้ถึงขอบลาน ท่าที่ไปโผล่หลังบอสจึงพาออกนอกลาน) · edge = เกินนี้เดินกลับเข้า · back = กลับเข้าถึงนี้ · dash = บอสไกลกว่านี้ไม่ใช้ท่าพุ่ง
 */
export const BOSS_STAND = { edge: BOSS_ARENA - 40, back: BOSS_ARENA - 120, dash: BOSS_ARENA - 150 } as const;
export const BOSS_IN_ID = "boss-in";

/** (G12.42) ล้มเพราะบอสตัวเดียวกันครบเท่านี้ AUTO เว้นบอสตัวนั้นนานเท่านี้ */
export const BOSS_FALLS = 2;
export const BOSS_SKIP_MS = 600_000;
/** บอสตีโดนเราภายในเท่านี้ก่อนล้ม = ล้มเพราะบอส (มอนตัวเล็กปิดท้ายก็นับ) */
const BOSS_BLAME_MS = 6000;

/**
 * (G12.42 หัวหน้าเลือก 1 ม.ค. 2027) AUTO ล้มเพราะบอสตัวเดิมซ้ำ: เลิกเริ่มตีบอสตัวนั้นชั่วคราว แล้วล่ามอนต่อ
 * ระหว่างเว้น (G12.43) = เดินออกจากลานและไม่ล่าในลานแบบบอสที่ไม่ได้ติ๊ก · ผู้เล่นคลิกบอสเอง = ล้างและตีได้ทันที · บอสถูกปราบ = เริ่มนับใหม่
 */
export class BossFalls {
  private readonly falls = new Map<string, number>();
  private readonly until = new Map<string, number>();
  private readonly homes = new Map<string, { mapId: string; home: Point }>();
  private last: { typeId: string; at: number } | undefined;
  /** บอสตัวนี้ตีโดนเรา */
  hurt(typeId: string, now: number): void { this.last = { typeId, at: now }; }
  /** AUTO ล้ม · คืนชนิดบอสเมื่อเพิ่งครบจำนวน (บอกผู้เล่นครั้งเดียว) */
  fell(now: number): string | undefined {
    const last = this.last;
    this.last = undefined;
    if (!last || now - last.at > BOSS_BLAME_MS || this.skips(last.typeId, now)) return undefined;
    const n = (this.falls.get(last.typeId) ?? 0) + 1;
    this.falls.set(last.typeId, n);
    if (n < BOSS_FALLS) return undefined;
    this.until.set(last.typeId, now + BOSS_SKIP_MS);
    return last.typeId;
  }
  /** (G12.43) เห็นบอสตัวนี้อยู่ที่ลานนี้ */
  note(typeId: string, mapId: string, home: Point): void { this.homes.set(typeId, { mapId, home }); }
  /** (G12.43) ลานของบอสที่เว้นอยู่ในแมพนี้ (จำไว้แม้มองไม่เห็นบอสแล้ว) */
  arenas(mapId: string, now: number): Point[] {
    return [...this.until.keys()].filter((id) => this.skips(id, now)).map((id) => this.homes.get(id)).filter((h) => h?.mapId === mapId).map((h) => h!.home);
  }
  skips(typeId: string, now: number): boolean {
    const until = this.until.get(typeId);
    if (until === undefined) return false;
    if (now < until) return true;
    this.forgive(typeId);
    return false;
  }
  forgive(typeId: string): false { this.falls.delete(typeId); this.until.delete(typeId); return false; }
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** ลานของบอสตัวนี้: จุดที่ใกล้ตัวบอสที่สุด */
export const bossHome = (b: Point & { typeId: string }): Point => [...(fieldBoss(b.typeId)?.homes ?? [])].sort((p, q) => dist(p, b) - dist(q, b))[0] ?? { x: b.x, y: b.y };

/** กลางลานของบอสที่เห็นอยู่: จำจุดที่บอสยืนตอนยังสงบ (บอสที่มีหลายลานพุ่งไปใกล้ลานอื่นได้) · ไม่เคยเห็นตอนสงบ = ลานในทะเบียนที่ใกล้สุดตอนเห็นครั้งแรก */
export class BossHomes {
  private readonly at = new Map<string, Point>();
  note(bosses: readonly Seen[]): void {
    for (const b of bosses) if (!this.at.has(b.id) || (b.mode === "idle" && b.hp >= b.maxHp)) this.at.set(b.id, bossHome(b));
  }
  of(b: Point & { id: string; typeId: string }): Point { return this.at.get(b.id) ?? bossHome(b); }
  clear(): void { this.at.clear(); }
}
/** จุดในลานที่ต้องเดินกลับเข้าไปก่อนตีบอส · undefined = อยู่ในลานแล้ว */
export function backInside(me: Point, home: Point): Point | undefined {
  const d = dist(me, home);
  return d <= BOSS_STAND.edge ? undefined : { x: home.x + (me.x - home.x) * BOSS_STAND.back / d, y: home.y + (me.y - home.y) * BOSS_STAND.back / d };
}

/** ลานที่ต้องเลี่ยง: เริ่มเมื่อบอสตีเรา จบเมื่อบอสตาย กลับมาเลือดเต็มและสงบ หรือไม่เห็นนานพอ */
export class BossAway {
  home: Point | undefined;
  goal: Point | undefined;
  private id = "";
  private seenAt = 0;
  private failed: Point[] = [];
  /** (G12.43) เลี่ยงเพราะเว้นบอสตัวนี้อยู่: เลี่ยงจนเลิกเว้น แม้บอสสงบหรือมองไม่เห็น */
  private held = false;
  clear(): void { this.home = this.goal = undefined; this.failed = []; this.held = false; }
  update(bosses: readonly Seen[], hitsUs: (id: string) => boolean, now: number, homeOf: (b: Seen) => Point = bossHome, arenas: readonly Point[] = [], me?: Point): void {
    const foe = bosses.find((b) => b.hp > 0 && b.mode !== "dead" && hitsUs(b.id));
    if (foe) {
      if (!this.home || this.id !== foe.id) { this.clear(); this.home = homeOf(foe); this.id = foe.id; }
      this.seenAt = now;
      this.held = arenas.some((a) => dist(a, this.home!) < 1);
      return;
    }
    const spared = (this.home && arenas.find((a) => dist(a, this.home!) < 1)) ?? (me && arenas.find((a) => dist(me, a) < BOSS_CLEAR - 25));
    if (spared) {
      if (!this.home || dist(spared, this.home) >= 1) { this.clear(); this.home = spared; this.id = ""; }
      this.held = true;
      return;
    }
    if (this.held) this.clear(); // เลิกเว้นแล้ว (ครบเวลา คลิกบอส หรือบอสถูกปราบ)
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

/** (G12.43) จุดนี้อยู่ในลานที่เว้นอยู่ หรือเดินตรงไปจาก me (นอกลาน) แล้วต้องตัดผ่านลาน */
export function throughArena(me: Point, p: Point, arenas: readonly Point[]): boolean {
  return arenas.some((h) => {
    if (dist(p, h) < BOSS_CLEAR) return true;
    const dx = p.x - me.x, dy = p.y - me.y, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((h.x - me.x) * dx + (h.y - me.y) * dy) / len)) : 0;
    return dist(me, h) >= BOSS_CLEAR - 25 && dist({ x: me.x + t * dx, y: me.y + t * dy }, h) < BOSS_CLEAR - 25;
  });
}
