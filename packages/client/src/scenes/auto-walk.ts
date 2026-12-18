// เดินอัตโนมัติไปเป้าหมายของบทสอน (ปุ่ม "นำทาง" ของตัวติดตาม) · เจ้าของไฟล์: แชมป์ (ทีมควบคุม) 16 ธ.ค. 2026 · G10.20
//
// สัญญากับทีมหน้าจอ (G10.19) และทีมเซิร์ฟเวอร์ (G10.2) อยู่ใน playtest-contract.md หัวข้อ "D (แชมป์) reply to item 4"
// - ใช้ตัวเดินตามคลิกขวาตัวเดิม (logic/click-move.ts) หาทางด้วยกติกาชนเดียวกับเซิร์ฟเวอร์ เซิร์ฟเวอร์ยังตัดสินตำแหน่งทุกก้าว
// - เป้าอยู่อีกแมพ = เดินเข้าประตูที่ไปแมพนั้นก่อน ถึงแมพใหม่แล้วเดินต่ออัตโนมัติ (ไม่เกิน MAX_HOPS ครั้ง)
// - หยุด (ผู้เล่นคุมเองเมื่อไรก็หยุด): แตะ WASD (สั้นแค่ไหนก็หยุด G10.10) คลิกขวาเดินเอง Shift พุ่ง ตี/สกิล กด F เก็บของ
//   เปิดบทพูด ล้ม หลุด ย้ายแมพที่ไม่ได้ตั้งใจ · (หัวหน้า 16 ธ.ค.: พุ่งยกเลิกนำทาง ไม่ทำตามพรีวิว V109c ที่พุ่งแล้วเดินต่อ)
// - ถึง NPC = ขอคุยแบบเดียวกับคลิก NPC (เปิดบทพูดอย่างเดียว ไม่ยืนยันอะไร) · ถึงมอน = หยุดในระยะตี ไม่ตีเอง
// - ถึงของตก = หยุดในระยะเก็บ ไม่เก็บเอง (ผู้เล่นกด F) · ของในกระเป๋า (bag) = ไม่ต้องเดิน คืน false
import { TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { PICKUP_RANGE } from "@upclass/shared/constants.ts";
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
  /**
   * (G2.10) ตำแหน่งตัวเราที่เซิร์ฟเวอร์ยืนยันล่าสุด (ไม่มี = ใช้ตัวที่ทายไว้) · ถึง NPC แล้วรอจนตัวนี้อยู่ในระยะคุยก่อนขอคุย
   * (เดิมขอคุยทันทีตอนตัวที่ทายไว้ถึง เซิร์ฟเวอร์ยังตามไม่ทัน ตอบ "ไกลเกิน")
   */
  confirmed?(): RoutePoint | undefined;
  /** (G2.10) ปิดหน้าต่างที่กันการเดิน (บทพูด ร้าน กระดาน แผนที่) ก่อนเริ่มนำทาง · เดิมกดนำทางตอนร้านยาเปิดอยู่แล้วไม่ขยับ */
  prepare?(): void;
}

/** ย้ายแมพระหว่างนำทางได้ไม่เกินเท่านี้ (บทสอน: เมือง ↔ ทุ่ง ครั้งเดียว) */
export const MAX_HOPS = 2;
/** หยุดห่างของตกเท่านี้ (ในระยะเก็บ เผื่อตัวที่เซิร์ฟเวอร์ยืนยันขาดจากตัวที่ทาย) */
export const DROP_STOP = PICKUP_RANGE - 36;
/** ถึงกลางประตูแล้วห้องไม่ย้ายภายในเท่านี้ = ประตูปิด/ไปไม่ได้ จบแบบติด */
export const GATE_WAIT_MS = 3000;
/** (G2.10) ถึง NPC แล้วรอตัวที่เซิร์ฟเวอร์ยืนยันเข้าระยะคุยได้ไม่เกินเท่านี้ แล้วขอคุยเลย (เซิร์ฟเวอร์ตัดสินเอง) */
export const TALK_WAIT_MS = 1500;
/** (G2.10) ตัวที่เซิร์ฟเวอร์ยืนยันต้องห่าง NPC ไม่เกินนี้จึงขอคุย (เผื่อจากระยะคุยของเซิร์ฟเวอร์) */
export const TALK_CONFIRM = TALK_RANGE - 16;

/** จุดหมายของการเดินช่วงนี้ · final = ถึงแล้วจบ (ไม่ใช่ประตูทางผ่าน) */
export interface AutoWalkLeg {
  walk: ClickMoveTarget;
  /** ประตูที่ต้องเข้า: แมพที่จะไปถึง */
  viaMap?: string;
  final: boolean;
  npcId?: string;
}

const dist = (a: RoutePoint, b: RoutePoint) => Math.hypot(a.x - b.x, a.y - b.y);

/** เป้า → จุดเดินช่วงถัดไปจากแมพนี้ · undefined = ไปไม่ได้จากที่นี่ (ไม่มีประตูไปแมพนั้น ไม่มีเป้า หรือเป้าในกระเป๋า) */
export function planLeg(target: AutoWalkTarget, host: Pick<AutoWalkHost, "mapId" | "me" | "links" | "npcs" | "monsters" | "monsterPos" | "drops">): AutoWalkLeg | undefined {
  if (target.kind === "bag") return undefined;
  const mapId = host.mapId();
  const me = host.me();
  if (!me) return undefined;
  // (G2.10) เป้าคือประตูที่พามาแมพนี้ (เช่น "กลับเมือง" ตอนอยู่ในเมืองแล้ว): ถึงแล้ว ไม่เดินย้อนเข้าประตูกลับไปแมพเดิม
  if (target.kind === "gate" && target.toMapId === mapId) return undefined;
  if (target.mapId !== mapId) {
    // ประตูบนแมพนี้ที่พาไปแมพของเป้า (บทสอนมีแค่เมือง ↔ ทุ่ง ไม่ต้องหาหลายทอด)
    const gate = nearestOf(host.links().filter((l) => l.to === target.mapId), me);
    return gate ? { walk: { x: gate.x, y: gate.y, kind: "ground", id: gate.id }, viaMap: target.mapId, final: false } : undefined;
  }
  switch (target.kind) {
    case "npc": {
      const n = host.npcs().find((x) => x.id === target.npcId);
      return n ? { walk: { x: n.x, y: n.y, stopWithin: TALK_RANGE - CLICK_STOP.npcInsideTalkRange, kind: "npc", id: n.id }, final: true, npcId: n.id } : undefined;
    }
    case "gate": {
      const links = host.links().filter((l) => l.to === target.toMapId);
      const gate = links.find((l) => l.id === target.linkId) ?? nearestOf(links, me);
      return gate ? { walk: { x: gate.x, y: gate.y, kind: "ground", id: gate.id }, viaMap: target.toMapId, final: true } : undefined;
    }
    case "monster": {
      const all = [...host.monsters()].filter((x) => x.typeId === target.typeId);
      const m = nearestOf(all.filter((x) => x.alive), me);
      if (!m) {
        // ไม่มีตัวที่ยังอยู่: เดินไปแถวที่ตัวชนิดนี้ตาย (ใกล้ถิ่นเกิด) รอมันเกิดใหม่ ไม่มีเลย = ไปไม่ได้
        const spot = nearestOf(all, me);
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
  /** เข้าประตูแล้ว รอถึงแมพนี้ */
  private awaitMap: string | undefined;
  private awaitSince = 0;
  /** (G2.10) ถึง NPC แล้ว รอตัวที่เซิร์ฟเวอร์ยืนยันเข้าระยะคุย */
  private talkWait: { npcId: string; since: number } | undefined;

  constructor(private readonly host: AutoWalkHost) {}

  get autoWalking(): boolean {
    return this.target !== undefined;
  }

  startAutoWalk(target: AutoWalkTarget): boolean {
    const now = performance.now();
    if (this.target) this.finish("cancelled", "user", now);
    const record: AutoWalkRecord = { at: now, target, started: false, legs: 0, hops: 0 };
    this.log.push(record);
    if (this.log.length > 30) this.log.shift();
    if (target.kind === "bag") return false;
    this.host.prepare?.();
    if (!this.host.canWalk()) return false;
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

  /** ตัวเดินตามคลิกหยุด (ฉากส่งต่อจาก ClickMover.onStop) */
  onClickStop(rec: Readonly<ClickMoveRecord>, now: number): void {
    if (!this.target || rec !== this.rec) return;
    this.rec = undefined;
    const why = rec.stop;
    const leg = this.leg;
    if (why === "arrived") {
      if (leg?.viaMap) {
        // ถึงกลางประตูแล้วแต่ห้องยังไม่ย้าย: รอ transfer (ประตูย้ายเมื่อเข้ารัศมี) ไม่ถือว่าติด
        this.awaitMap = leg.viaMap;
        this.awaitSince = now;
        return;
      }
      if (leg?.npcId) {
        this.talkWait = { npcId: leg.npcId, since: now };
        this.update(now);
        return;
      }
      this.finish("arrived", why, now);
      return;
    }
    if (why === "transfer" && leg?.viaMap) {
      this.awaitMap = leg.viaMap;
      this.awaitSince = now;
      return;
    }
    this.finish(why === "blocked" || why === "no-route" ? "blocked" : "cancelled", why, now);
  }

  /** ทุกเฟรม (หลังรู้แมพและสถานะย้ายแมพของเฟรมนี้) */
  update(now: number): void {
    if (!this.target) return;
    if (this.talkWait) {
      const wait = this.talkWait;
      const npc = this.host.npcs().find((n) => n.id === wait.npcId);
      // ไม่รู้ตำแหน่งที่เซิร์ฟเวอร์ยืนยัน = ขอคุยเลยแบบเดิม
      const at = this.host.confirmed?.();
      if (npc && at && dist(at, npc) > TALK_CONFIRM && now - wait.since < TALK_WAIT_MS) return;
      this.talkWait = undefined;
      this.host.interact(wait.npcId);
      this.finish("arrived", "arrived", now);
      return;
    }
    if (this.awaitMap !== undefined) {
      if (this.host.transferring()) return;
      const mapId = this.host.mapId();
      if (mapId !== this.awaitMap) {
        if (now - this.awaitSince > GATE_WAIT_MS) this.finish("blocked", "blocked", now);
        return;
      }
      this.awaitMap = undefined;
      const record = this.current!;
      record.hops++;
      if (this.leg?.final) return this.finish("arrived", "arrived", now);
      if (record.hops > MAX_HOPS) return this.finish("blocked", "hop-limit", now);
      if (!this.host.canWalk()) return;
      if (!this.walkLeg(now)) this.finish("blocked", "no-leg", now);
    }
  }

  /** ฉากย้ายแมพเอง (ไม่ได้มาจากนำทาง) หรือเปลี่ยนแมพแบบอื่น */
  onMapChanged(mapId: string, now: number): void {
    if (!this.target || this.awaitMap === mapId) return;
    if (this.awaitMap === undefined) this.finish("cancelled", "map", now);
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
    this.talkWait = undefined;
    this.onAutoWalkEnd?.(end);
  }
}
