// (G18.69 แชมป์ E 23 ธ.ค. 2026 · หัวหน้าอนุมัติแบบ) ส่งให้ผู้เล่นแต่ละคนเฉพาะมอนที่อยู่ใกล้ตัว
// สวิตช์ cfg.nearMonsters (ค่าเริ่มปิด): ห้องใช้ FieldStateNear (monsters ติด .view()) และผู้เล่นแต่ละคนมี StateView ของตัวเอง
// ไฟล์นี้ตัดสินแค่ว่า "ใครได้รับมอนตัวไหน" · การตี ดาเมจ ของดรอป เควส และการตรวจคำสั่งของ AUTO ยังอ่านมอนครบจาก state.monsters
// ตัวเลขและเหตุผลอยู่ในแบบ (โน้ตกลุ่ม E-near-monsters/design.md) · ขนาดแมพมาจากผังแมพของห้อง ไม่ตายตัว
import { StateView } from "@colyseus/schema";
import type { MonsterState } from "./state.ts";
import { NEAR_BOX, inBox as boxHas, nearCentre as boxCentre } from "@upclass/shared/rules/near-box.ts";

type Point = { readonly x: number; readonly y: number };
type Size = { readonly width: number; readonly height: number };
type Box = { readonly w: number; readonly h: number };

export const NEAR = {
  /** จอกว้างสุดที่ออกแบบไว้ 2560×1440 CSS ที่กล้อง 100% (สเกล 0.805) = 3180×1789 หน่วยโลก · ครึ่งจอ */
  screenHalf: NEAR_BOX.screenHalf,
  /** เพิ่มมอนเมื่อเข้ากล่องนี้ (ครึ่งกว้าง ครึ่งสูง) = ครึ่งจอกว้างสุด + เผื่อราว 360 */
  add: NEAR_BOX.add,
  /** เอาออกเมื่อพ้นกล่องนี้ (ใหญ่กว่ากล่องเพิ่ม 300) · มอนเดินวนที่ขอบไม่กะพริบ และเข้าออกนอกจอเสมอ */
  drop: NEAR_BOX.drop,
  /** ตรวจทุกคนทุก 5 รอบ (250 ms) แบ่งคนละรอบให้งานต่อรอบเท่ากัน */
  everyTicks: 5,
  /** ตำแหน่งเปลี่ยนเกินระยะนี้จากการตรวจครั้งก่อน (พุ่ง ฟื้น วาร์ป) = ตรวจทันที · เดินปกติ 250 ms ได้ราว 55 */
  jump: 200,
  auto: {
    /** 30 เมตร (64 หน่วยต่อเมตร) = รัศมีมากสุดในหน้าต่าง AUTO */
    maxRadius: 30 * 64,
    /** จุดเริ่ม AUTO ต้องห่างตัวไม่เกินนี้ ทั้งตอนรับข้อความและตอนตรวจ */
    anchorMax: 2500,
    /** ขอบวง: เพิ่มเมื่อเข้าในรัศมี + 100 · เอาออกเมื่อพ้นรัศมี + 300 */
    addPad: 100,
    dropPad: 300,
    /** รับการตั้งพื้นที่ใหม่ไม่ถี่กว่านี้ต่อคน (การปิดพื้นที่รับเสมอ) */
    minGapMs: 500,
  },
} as const;

/** จุดกลางกล่อง: ตำแหน่งตัวละครที่ดันเข้าในแมพแบบเดียวกับกล้องของจอกว้างสุด (กล้องหยุดที่ขอบแมพ) · แมพเล็กกว่าจอ = กลางแมพ */
export function nearCentre(p: Point, map: Size): Point {
  return boxCentre(p, map);
}

export const inBox = (c: Point, p: Point, b: Box): boolean => boxHas(c, p, b);

export type AutoArea = { x: number; y: number; r: number };

/**
 * อ่าน C2S.autoArea · AutoArea = รับ · null = ปิดพื้นที่ ({} หรือรัศมี 0) · undefined = ไม่รับ (ผิดรูป นอกแมพ ไกลตัว)
 * รัศมีเกิน 30 เมตรตัดเหลือ 30 เมตร
 */
export function readAutoArea(raw: unknown, me: Point, map: Size): AutoArea | null | undefined {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const { x, y, r } = raw as Record<string, unknown>;
  if (x === undefined && y === undefined && r === undefined) return null;
  if (typeof x !== "number" || typeof y !== "number" || typeof r !== "number") return undefined;
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(r)) return undefined;
  if (r <= 0) return null;
  if (x < 0 || y < 0 || x > map.width || y > map.height) return undefined;
  if (Math.hypot(x - me.x, y - me.y) > NEAR.auto.anchorMax) return undefined;
  return { x, y, r: Math.min(r, NEAR.auto.maxRadius) };
}

/** มอนตามที่ห้องให้ (สมองมอน MonsterBrain ตรงรูปนี้) */
export interface NearMonster {
  readonly id: string;
  readonly state: MonsterState;
  readonly spawnSeq: number;
  readonly targetSession: string | null;
  /** (G18.171) จำนวนจอที่ได้รับตัวนี้ · ไฟล์นี้นับ สมองมอนอ่าน */
  watchers?: number | undefined;
}

/** ผู้เล่นตามที่ห้องให้ */
export interface NearPlayer {
  readonly sessionId: string;
  readonly x: number;
  readonly y: number;
  /** (Archer) มอนที่ตีตราไว้ · "" = ไม่มี */
  readonly markTargetId: string;
}

/** seen (G18.171) = มอนที่อยู่ใน view ของคนนี้ (ถามเร็วกว่าถาม StateView และใช้นับ watchers) */
type Seat = { view: StateView; seen: Set<NearMonster>; slot: number; at?: Point; auto?: AutoArea; autoAt: number };

export class NearMonsters {
  private readonly seats = new Map<string, Seat>();
  /** spawnSeq ล่าสุดที่เห็นของมอนแต่ละตัว · เปลี่ยน = เพิ่งเกิดใหม่ · ไม่มี = เพิ่งเข้าแมพ */
  private readonly seqs = new Map<string, number>();
  private ticks = 0;
  private joins = 0;

  constructor(private readonly map: Size) {}

  /** onJoin: มุมมองใหม่พร้อมมอนใกล้ตัว ก่อนห้องส่งสถานะแรก (จอโหลดเปลี่ยนแมพรอภาพมอนในจอได้ครบ) · ห้องใส่เป็น client.view */
  join(player: NearPlayer, monsters: Iterable<NearMonster>): StateView {
    this.leave(player.sessionId);
    const seat: Seat = { view: new StateView(), seen: new Set(), slot: this.joins++ % NEAR.everyTicks, autoAt: -Infinity };
    this.seats.set(player.sessionId, seat);
    this.pass(seat, player, monsters, true);
    return seat.view;
  }

  /** ออกจากห้อง หรือหน้าเก่าถูกหน้าใหม่แทน: ทิ้งมุมมองและพื้นที่ AUTO */
  leave(sessionId: string): void {
    const seat = this.seats.get(sessionId);
    if (!seat) return;
    this.seats.delete(sessionId);
    for (const m of seat.seen) m.watchers = Math.max(0, (m.watchers ?? 0) - 1);
    seat.seen.clear();
    seat.view.dispose();
  }

  viewOf(sessionId: string): StateView | undefined {
    return this.seats.get(sessionId)?.view;
  }

  /** ต่อใหม่: ตรวจคนนี้ทันที (ฟื้นและวาร์ปจับได้เองจากระยะกระโดดใน tick) */
  refresh(player: NearPlayer, monsters: Iterable<NearMonster>): void {
    const seat = this.seats.get(player.sessionId);
    if (seat) this.pass(seat, player, monsters, true);
  }

  /** C2S.autoArea · true = รับ · การปิดรับเสมอ · การตั้งใหม่ห่างกันอย่างน้อย minGapMs · มีผลแค่ว่าส่งมอนตัวไหน */
  setAuto(player: NearPlayer, raw: unknown, now: number): boolean {
    const seat = this.seats.get(player.sessionId);
    if (!seat) return false;
    const area = readAutoArea(raw, player, this.map);
    if (area === undefined) return false;
    if (area === null) {
      delete seat.auto;
      return true;
    }
    if (now - seat.autoAt < NEAR.auto.minGapMs) return false;
    seat.auto = area;
    seat.autoAt = now;
    return true;
  }

  autoOf(sessionId: string): AutoArea | undefined {
    return this.seats.get(sessionId)?.auto;
  }

  /** ท้ายรอบคำนวณของห้อง · players = ทุกคนในห้อง · monsters = ทุกตัวที่อยู่ใน state.monsters */
  tick(players: Iterable<NearPlayer>, monsters: readonly NearMonster[]): void {
    const slot = this.ticks++ % NEAR.everyTicks;
    // เกิดใหม่ (บ้านใหม่อาจไกล) หรือเพิ่งเข้าแมพ (สไลม์ซ่อนของ Mage): ตรวจตัวนั้นกับทุกคนในรอบนี้
    const fresh: NearMonster[] = [];
    for (const m of monsters) {
      if (this.seqs.get(m.id) === m.spawnSeq) continue;
      this.seqs.set(m.id, m.spawnSeq);
      m.watchers ??= 0;
      fresh.push(m);
    }
    if (slot === 0 && this.seqs.size > monsters.length) {
      const ids = new Set(monsters.map((m) => m.id));
      for (const id of this.seqs.keys()) if (!ids.has(id)) this.seqs.delete(id);
    }
    for (const p of players) {
      const seat = this.seats.get(p.sessionId);
      if (!seat) continue;
      const jumped = !seat.at || Math.hypot(p.x - seat.at.x, p.y - seat.at.y) > NEAR.jump;
      if (seat.slot === slot || jumped) this.pass(seat, p, monsters, true);
      else if (fresh.length) this.pass(seat, p, fresh, false);
    }
  }

  private pass(seat: Seat, p: NearPlayer, monsters: Iterable<NearMonster>, full: boolean): void {
    const c = nearCentre(p, this.map);
    const a = seat.auto;
    const auto = a && Math.hypot(p.x - a.x, p.y - a.y) <= NEAR.auto.anchorMax ? a : undefined;
    const { view, seen } = seat;
    for (const m of monsters) {
      const has = seen.has(m);
      if (wants(p, m, c, auto, has) === has) continue;
      if (has) {
        view.remove(m.state);
        seen.delete(m);
      } else {
        view.add(m.state);
        seen.add(m);
      }
      m.watchers = Math.max(0, (m.watchers ?? 0) + (has ? -1 : 1));
    }
    if (full) seat.at = { x: p.x, y: p.y };
  }
}

/** has = มีอยู่แล้ว: ใช้กล่องและขอบวงที่ใหญ่กว่า (เพิ่มง่ายกว่าเอาออก จึงไม่กะพริบ) */
function wants(p: NearPlayer, m: NearMonster, c: Point, auto: AutoArea | undefined, has: boolean): boolean {
  // มอนที่กำลังไล่เรา ถูกเรายั่ว หรือถูกเราตีตรา: ส่งเสมอแม้อยู่นอกกล่อง
  if (m.targetSession === p.sessionId) return true;
  const s = m.state;
  if (inBox(c, s, has ? NEAR.drop : NEAR.add)) return true;
  if (s.tauntBy === p.sessionId || (p.markTargetId !== "" && p.markTargetId === m.id)) return true;
  return !!auto && Math.hypot(s.x - auto.x, s.y - auto.y) <= auto.r + (has ? NEAR.auto.dropPad : NEAR.auto.addPad);
}
