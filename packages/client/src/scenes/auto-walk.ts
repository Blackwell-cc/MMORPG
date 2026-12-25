// เดินอัตโนมัติไปเป้าหมายของบทสอน (ปุ่ม "นำทาง" ของตัวติดตาม) · เจ้าของไฟล์: แชมป์ (ทีมควบคุม) 16 ธ.ค. 2026 · G10.20
//
// สัญญากับทีมหน้าจอ (G10.19) และทีมเซิร์ฟเวอร์ (G10.2) อยู่ใน playtest-contract.md หัวข้อ "D (แชมป์) reply to item 4"
// - ใช้ตัวเดินตามคลิกขวาตัวเดิม (logic/click-move.ts) หาทางด้วยกติกาชนเดียวกับเซิร์ฟเวอร์ เซิร์ฟเวอร์ยังตัดสินตำแหน่งทุกก้าว
// - เป้าอยู่อีกแมพ = เดินเข้าประตูที่ไปแมพนั้นก่อน ถึงแมพใหม่แล้วเดินต่ออัตโนมัติ (ไม่เกิน MAX_HOPS ครั้ง)
// - หยุด (ผู้เล่นคุมเองเมื่อไรก็หยุด): แตะ WASD (สั้นแค่ไหนก็หยุด G10.10) คลิกขวาเดินเอง ตี/สกิล
//   เปิดบทพูด ล้ม หลุด ย้ายแมพที่ไม่ได้ตั้งใจ
// - (G2.16 เจ้าของสั่ง 26 ธ.ค. 2026) Shift พุ่งไม่หยุดนำทางแล้ว: พุ่งจบเดินต่อ (แทนกติกาเดิม 16 ธ.ค. ที่พุ่งยกเลิกนำทาง)
// - ถึง NPC = ขอคุยแบบเดียวกับคลิก NPC (เปิดบทพูดอย่างเดียว ไม่ยืนยันอะไร) · ถึงมอน = หยุดในระยะตี ไม่ตีเอง
// - ถึงของตก = หยุดในระยะเดินทับให้ระบบเก็บอัตโนมัติ · ของในกระเป๋า (bag) = ไม่ต้องเดิน คืน false
import { TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { CONTACT_RADIUS } from "../logic/walk-pickup.ts";
import type { MapLink } from "@upclass/shared/data/maps.ts";
import { CLICK_STOP, type ClickMoveRecord, type ClickMoveStop, type ClickMoveTarget } from "../logic/click-move.ts";
import type { RoutePoint } from "../logic/route.ts";

/**
 * เป้าหมายของขั้นบทสอน (สัญญา G10.19/G10.2) · เมื่อทีม A ใส่ packages/shared/src/data/tutorial.ts แล้ว
 * ชนิดนี้ต้องตรงกับ TutorialTarget ของที่นั่น (ข้อทดสอบ auto-walk.test.ts ตรวจรูปร่าง)
 */
export type AutoWalkTarget =
  | { kind: "npc"; mapId: string; npcId: string }
  | { kind: "gate"; mapId: string; toMapId: string; linkId?: string }
  | { kind: "monster"; mapId: string; typeId: string }
  | { kind: "drops"; mapId: string; itemTypeId: string }
  | { kind: "bag"; itemTypeId: string };

export type AutoWalkEnd = "arrived" | "cancelled" | "blocked";

/** สิ่งที่หน้าจอ (ตัวติดตามของทีม C) เรียกใช้ · ชื่อตามที่ตกลงในสัญญา */
export interface AutoWalkApi {
  startAutoWalk(target: AutoWalkTarget): boolean;
  stopAutoWalk(): void;
  readonly autoWalking: boolean;
  /** เรียกครั้งเดียวทุกครั้งที่นำทางจบ (ไม่ใส่ก็ได้) */
  onAutoWalkEnd?: ((why: AutoWalkEnd) => void) | undefined;
}

/** ข้อมูลที่ฉากให้ (ทดสอบแทนด้วยของปลอมได้) */
export interface AutoWalkHost {
  mapId(): string;
  /** ตอนนี้เริ่มเดินเองได้ไหม (ต่ออยู่ ไม่ล้ม ไม่มีบทพูด/หน้าต่างที่กันเดิน ไม่ได้ย้ายแมพอยู่) */
  canWalk(): boolean;
  transferring(): boolean;
  me(): RoutePoint | undefined;
  links(): readonly MapLink[];
  npcs(): readonly { id: string; x: number; y: number }[];
  /** มอนทุกตัวในห้อง · alive=false = ตายรอเกิดใหม่ (ตำแหน่งคือที่ตาย ใกล้ถิ่นเกิดของมัน) */
  monsters(): Iterable<{ id: string; typeId: string; x: number; y: number; alive: boolean }>;
  /** (G18.69) จุดเกิดมอนของแมพนี้จากห้อง [ชนิด, x, y] · ห้องที่ส่งเฉพาะมอนใกล้ตัว: ไม่เห็นมอนชนิดนั้นเลยก็เดินไปแถวที่มันเกิด */
  sites?(): readonly (readonly [string, number, number])[];
  /** ตำแหน่งล่าสุดของมอนตัวนี้ (ตายแล้ว = undefined) */
  monsterPos(id: string): RoutePoint | undefined;
  /** ของตกที่เก็บได้: ของเรา (mine) หรือหมดสิทธิ์ก่อนแล้ว */
  drops(): Iterable<{ id: string; itemTypeId: string; x: number; y: number; mine: boolean }>;
  /** เริ่มเดินด้วยตัวเดินตามคลิก · คืนบันทึกของการเดินครั้งนี้ หาทางไม่ได้ = undefined */
  walk(target: ClickMoveTarget, now: number): Readonly<ClickMoveRecord> | undefined;
  /** หยุดตัวเดินตามคลิก (ปุ่มหยุดของตัวติดตาม) */
  stopWalk(now: number): void;
  /** ขอคุย NPC (เหมือนคลิก NPC) */
  interact(npcId: string): void;
}

/** ย้ายแมพระหว่างนำทางได้ไม่เกินเท่านี้ (บทสอน: เมือง ↔ ทุ่ง ครั้งเดียว) */
export const MAX_HOPS = 2;
/** หยุดห่างของตกเท่านี้ (ในระยะเก็บ เผื่อตัวที่เซิร์ฟเวอร์ยืนยันขาดจากตัวที่ทาย) */
export const DROP_STOP = CONTACT_RADIUS * 0.6;
/**
 * ถึงประตูแล้วห้องไม่ย้ายภายในเท่านี้ = ประตูปิด/ไปไม่ได้ จบแบบติด
 * (G10.67) เดิม 3 วินาทีตามนาฬิกา: หน้าเว็บค้างหรือข้อความย้ายแมพมาช้าก็หมดเวลา จุดหมายหาย แล้วห้องค่อยย้าย ตัวละครยืนเฉยในเมือง
 */
export const GATE_WAIT_MS = 6000;
/** (G10.67) เวลารอนับทีละเฟรม เฟรมละไม่เกินเท่านี้ (แบบ frameCapMs ของ click-move) หน้าเว็บค้างเฟรมเดียวไม่กินเวลารอ */
export const WAIT_FRAME_CAP_MS = 100;
/** (G10.67) ถึงแมพใหม่แล้วยังเริ่มเดินไม่ได้: ลองใหม่ห่างกันเท่านี้ ไม่เกิน ENTRY_WAIT_MS แล้วจบแบบติด */
export const ENTRY_RETRY_MS = 250;
export const ENTRY_WAIT_MS = 3000;
/** (G10.67) ตัวเดินบอก "ติด" ห่างขอบวงประตูไม่เกินเท่านี้ = ห้องหยุดตัวเรารอย้ายแมพแล้ว ข้อความย้ายยังมาไม่ถึง */
export const GATE_EDGE_PX = 48;

/** จุดหมายของการเดินช่วงนี้ · final = ถึงแล้วจบ (ไม่ใช่ประตูทางผ่าน) */
export interface AutoWalkLeg {
  walk: ClickMoveTarget;
  /** ประตูที่ต้องเข้า: แมพที่จะไปถึง */
  viaMap?: string;
  /** รัศมีวงของประตูนั้น */
  ring?: number;
  final: boolean;
  npcId?: string;
}

const dist = (a: RoutePoint, b: RoutePoint) => Math.hypot(a.x - b.x, a.y - b.y);

/** เป้า → จุดเดินช่วงถัดไปจากแมพนี้ · undefined = ไปไม่ได้จากที่นี่ (ไม่มีประตูไปแมพนั้น ไม่มีเป้า หรือเป้าในกระเป๋า) */
export function planLeg(target: AutoWalkTarget, host: Pick<AutoWalkHost, "mapId" | "me" | "links" | "npcs" | "monsters" | "monsterPos" | "drops" | "sites">): AutoWalkLeg | undefined {
  if (target.kind === "bag") return undefined;
  const mapId = host.mapId();
  const me = host.me();
  if (!me) return undefined;
  if (target.mapId !== mapId) {
    // ประตูบนแมพนี้ที่พาไปแมพของเป้า (บทสอนมีแค่เมือง ↔ ทุ่ง ไม่ต้องหาหลายทอด)
    const gate = nearestOf(host.links().filter((l) => l.to === target.mapId), me);
    return gate ? { walk: { x: gate.x, y: gate.y, kind: "ground", id: gate.id }, viaMap: target.mapId, ring: gate.radius, final: false } : undefined;
  }
  switch (target.kind) {
    case "npc": {
      const n = host.npcs().find((x) => x.id === target.npcId);
      return n ? { walk: { x: n.x, y: n.y, stopWithin: TALK_RANGE - CLICK_STOP.npcInsideTalkRange, kind: "npc", id: n.id }, final: true, npcId: n.id } : undefined;
    }
    case "gate": {
      const links = host.links().filter((l) => l.to === target.toMapId);
      const gate = links.find((l) => l.id === target.linkId) ?? nearestOf(links, me);
      return gate ? { walk: { x: gate.x, y: gate.y, kind: "ground", id: gate.id }, viaMap: target.toMapId, ring: gate.radius, final: true } : undefined;
    }
    case "monster": {
      const all = [...host.monsters()].filter((x) => x.typeId === target.typeId);
      const m = nearestOf(all.filter((x) => x.alive), me);
      if (!m) {
        // ไม่มีตัวที่ยังอยู่: เดินไปแถวที่ตัวชนิดนี้ตาย (ใกล้ถิ่นเกิด) รอมันเกิดใหม่ ไม่มีเลย = ไปไม่ได้
        // (G18.69) ไม่รู้จักตัวไหนเลย (อยู่ไกลเกินที่ห้องส่ง): จุดเกิดของชนิดนี้ที่ใกล้สุด
        const spot = nearestOf(all, me) ?? nearestOf((host.sites?.() ?? []).flatMap(([typeId, x, y], i) => typeId === target.typeId ? [{ id: `site:${i}`, x, y }] : []), me);
        return spot ? { walk: { x: spot.x, y: spot.y, stopWithin: CLICK_STOP.monster, kind: "ground", id: spot.id }, final: true } : undefined;
      }
      const id = m.id;
      return { walk: { x: m.x, y: m.y, stopWithin: CLICK_STOP.monster, follow: () => host.monsterPos(id), kind: "monster", id }, final: true };
    }
    case "drops": {
      const all = [...host.drops()].filter((d) => d.itemTypeId === target.itemTypeId);
      const d = nearestOf(all.filter((x) => x.mine), me) ?? nearestOf(all, me);
      return d ? { walk: { x: d.x, y: d.y, stopWithin: DROP_STOP, kind: "ground", id: d.id }, final: true } : undefined;
    }
  }
}

function nearestOf<T extends { x: number; y: number }>(list: readonly T[], me: RoutePoint): T | undefined {
  let best: T | undefined;
  for (const x of list) if (!best || dist(x, me) < dist(best, me)) best = x;
  return best;
}

/** บันทึกการนำทาง (สคริปต์ทดสอบอ่านจาก __upclass.autoWalk.log) */
export interface AutoWalkRecord {
  at: number;
  target: AutoWalkTarget;
  started: boolean;
  legs: number;
  hops: number;
  end?: AutoWalkEnd;
  stop?: ClickMoveStop | "no-leg" | "user" | "hop-limit";
  endedAt?: number;
}

export class AutoWalk implements AutoWalkApi {
  onAutoWalkEnd: ((why: AutoWalkEnd) => void) | undefined;
  readonly log: AutoWalkRecord[] = [];
  private target: AutoWalkTarget | undefined;
  private leg: AutoWalkLeg | undefined;
  private rec: Readonly<ClickMoveRecord> | undefined;
  private current: AutoWalkRecord | undefined;
  /** เข้าประตูแล้ว รอถึงแมพนี้ · ถึงแล้วยังค้างไว้จนขาต่อไปเริ่มเดินจริง */
  private awaitMap: string | undefined;
  /** ถึงแมพที่รอแล้ว เหลือเริ่มเดินขาต่อไป */
  private entered = false;
  /** (G2.16) พุ่งระหว่างรอประตู: ยังต้องดูว่าหลุดออกนอกวงไหม */
  private pushed = false;
  private waitedMs = 0;
  private frameAt = 0;
  private retryAt = 0;

  constructor(private readonly host: AutoWalkHost) {}

  get autoWalking(): boolean {
    return this.target !== undefined;
  }

  /** (G10.67) ยืนรอประตูหรือรอเริ่มขาต่อไป (ตัวเดินตามคลิกหยุดอยู่ จึงไม่มี onStop มาบอกเมื่อผู้เล่นคุมเอง) */
  get waiting(): boolean {
    return this.awaitMap !== undefined;
  }

  startAutoWalk(target: AutoWalkTarget): boolean {
    const now = performance.now();
    if (this.target) this.finish("cancelled", "user", now);
    const record: AutoWalkRecord = { at: now, target, started: false, legs: 0, hops: 0 };
    this.log.push(record);
    if (this.log.length > 30) this.log.shift();
    if (target.kind === "bag" || !this.host.canWalk()) return false;
    this.current = record;
    this.target = target;
    if (!this.walkLeg(now)) {
      this.target = undefined;
      this.current = undefined;
      record.stop = "no-leg";
      return false;
    }
    record.started = true;
    return true;
  }

  stopAutoWalk(): void {
    if (!this.target) return;
    const now = performance.now();
    const walking = this.rec !== undefined;
    this.finish("cancelled", "user", now);
    if (walking) this.host.stopWalk(now);
  }

  /** (G2.16) พุ่งระหว่างยืนรอประตู: ถ้าหลุดออกนอกวงประตู update() เดินกลับเข้าไปเอง (ระหว่างเดินปกติ ตัวเดินตามคลิกจัดการเอง) */
  dashed(): void {
    if (this.awaitMap !== undefined && !this.entered) this.pushed = true;
  }

  /** ตัวเดินตามคลิกหยุด (ฉากส่งต่อจาก ClickMover.onStop) */
  onClickStop(rec: Readonly<ClickMoveRecord>, now: number): void {
    if (!this.target || rec !== this.rec) return;
    this.rec = undefined;
    const why = rec.stop;
    const leg = this.leg;
    // ถึงกลางประตูแล้วแต่ห้องยังไม่ย้าย: รอ transfer (ประตูย้ายเมื่อเข้ารัศมี) ไม่ถือว่าติด
    // (G10.67) ติดที่ขอบวงก็รอเหมือนกัน: เซิร์ฟเวอร์หยุดตัวเราทันทีที่ออกตั๋ว ตัวเดินอาจบอก "ติด" ก่อนข้อความย้ายมาถึง
    if (leg?.viaMap && (why === "arrived" || why === "transfer" || (why === "blocked" && this.atGate(leg)))) {
      this.awaitMap = leg.viaMap;
      this.pushed = false;
      this.entered = false;
      this.waitedMs = 0;
      this.frameAt = now;
      return;
    }
    if (why === "arrived") {
      if (leg?.npcId) this.host.interact(leg.npcId);
      this.finish("arrived", why, now);
      return;
    }
    this.finish(why === "blocked" || why === "no-route" ? "blocked" : "cancelled", why, now);
  }

  /** ทุกเฟรม (หลังรู้แมพและสถานะย้ายแมพของเฟรมนี้) */
  update(now: number): void {
    const frameMs = Math.min(Math.max(0, now - this.frameAt), WAIT_FRAME_CAP_MS);
    this.frameAt = now;
    if (!this.target || this.awaitMap === undefined || this.host.transferring()) return;
    this.waitedMs += frameMs;
    if (this.host.mapId() !== this.awaitMap) {
      if (this.pushed && this.leg && !this.atGate(this.leg) && this.host.canWalk()) {
        this.pushed = false;
        if (this.walkLeg(now)) {
          this.awaitMap = undefined;
          return;
        }
      }
      if (this.waitedMs > GATE_WAIT_MS) this.finish("blocked", "blocked", now);
      return;
    }
    if (!this.entered) {
      this.entered = true;
      this.waitedMs = 0;
      this.retryAt = now;
      const record = this.current!;
      record.hops++;
      if (this.leg?.final) return this.finish("arrived", "arrived", now);
      if (record.hops > MAX_HOPS) return this.finish("blocked", "hop-limit", now);
    }
    // (G10.67) เลิกรอเมื่อขาต่อไปเริ่มเดินจริงเท่านั้น: เดิมเลิกรอก่อน เฟรมนั้นเดินไม่ได้พอดี = ไม่เริ่มอีกเลย กล่องค้างที่ "หยุดนำทาง"
    if (this.host.canWalk() && now >= this.retryAt) {
      this.retryAt = now + ENTRY_RETRY_MS;
      if (this.walkLeg(now)) {
        this.awaitMap = undefined;
        return;
      }
    }
    if (this.waitedMs > ENTRY_WAIT_MS) this.finish("blocked", "no-leg", now);
  }

  /** ฉากย้ายแมพเอง (ไม่ได้มาจากนำทาง) หรือเปลี่ยนแมพแบบอื่น · รอประตูอยู่แต่ไปโผล่แมพอื่น = เลิกทันทีเหมือนกัน */
  onMapChanged(mapId: string, now: number): void {
    if (!this.target || this.awaitMap === mapId) return;
    this.finish("cancelled", "map", now);
  }

  private atGate(leg: AutoWalkLeg): boolean {
    const me = this.host.me();
    return !!me && dist(me, leg.walk) <= (leg.ring ?? 0) + GATE_EDGE_PX;
  }

  private walkLeg(now: number): boolean {
    const leg = planLeg(this.target!, this.host);
    if (!leg) return false;
    const rec = this.host.walk(leg.walk, now);
    if (!rec) return false;
    this.leg = leg;
    this.rec = rec;
    this.current!.legs++;
    return true;
  }

  private finish(end: AutoWalkEnd, stop: AutoWalkRecord["stop"], now: number): void {
    const record = this.current;
    if (record) {
      record.end = end;
      record.stop = stop;
      record.endedAt = now;
    }
    this.target = undefined;
    this.leg = undefined;
    this.rec = undefined;
    this.current = undefined;
    this.awaitMap = undefined;
    this.onAutoWalkEnd?.(end);
  }
}
