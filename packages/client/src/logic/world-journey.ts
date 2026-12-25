import { layoutForMap, roomForMap } from "@upclass/shared/data/world.ts";
import type { MapLink } from "@upclass/shared/data/maps.ts";

export interface GateLeg {
  from: string;
  to: string;
  gate: MapLink;
}

// Resolve the exact sequence shown by the atlas. Neither a disabled room nor
// a one-way or decorative opening can become an automatic travel target.
export function gateLegs(here: string, maps: readonly string[]): GateLeg[] {
  if (maps.length < 2 || maps[0] !== here || new Set(maps).size !== maps.length) return [];
  const legs: GateLeg[] = [];
  for (let i = 1; i < maps.length; i++) {
    const from = maps[i-1]!, to = maps[i]!;
    if (!roomForMap(from) || !roomForMap(to)) return [];
    const gate = layoutForMap(from)?.links?.find(l => l.to === to);
    if (!gate || !layoutForMap(to)?.links?.some(l => l.to === from)) return [];
    legs.push({ from, to, gate });
  }
  return legs;
}

/**
 * (G9.96 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ถึงประตูในเครื่องแล้ว ห้องยังเห็นเรานอกวงนานเท่านี้ = เดินเข้าประตูใหม่ (ms)
 * ห้องออกตั๋วจากตำแหน่งของห้องเอง (server/src/world/links.ts LinkWatcher.update) ส่วน "ถึงแล้ว" ตัดสินจากตำแหน่งที่เครื่องทาย
 * ห้องเดินตามทิศที่ส่งไปช้ากว่า ทิศเปลี่ยนตอนเลี้ยวมาถึงไม่พร้อมกัน ไถลกับเสาประตูได้ แล้วหยุดนอกวง เครื่องดึงตัวเรากลับไปตรงนั้น
 * เดิมรอ 5 วินาทีแล้วเลิกนำทาง (วัด 5 Mbit/s 80 ms: ห่างกลางวง 10 px ในเครื่อง วาร์ปไม่เริ่ม 2 ครั้งใน 2 รอบ เดินใหม่แล้วไปได้)
 */
export const GATE_REWALK_MS = 600;
/** (G9.96) เดินเข้าประตูใหม่ได้ไม่เกินเท่านี้ครั้งต่อประตู แล้วกติกาเดิม (รอ 5 วินาที) ตัดสิน */
export const GATE_REWALKS = 2;
/** (G9.96) ตำแหน่งของห้องต้องอยู่ลึกเข้าไปในวงอย่างน้อยเท่านี้ (px) ถึงนับว่าอยู่ในวง (ปัดเศษ ตัวเลขของห้องมาเป็นช่วง ๆ) */
const GATE_INSIDE_MARGIN = 2;

// A leg is consumed only after the server's transfer event AND arrival in
// the expected room. Reaching the circle locally is not a room change.
export class WorldJourney {
  private index = 0;
  private crossing = false;
  private waitingUntil = Infinity;
  /** (G9.96) เวลาที่ถึงประตูในเครื่อง (ยังไม่ได้ตั๋ว) · undefined = ยังเดินอยู่ */
  private reachedAt: number | undefined;
  private rewalks = 0;

  constructor(private readonly legs: readonly GateLeg[]) {}

  get current() { return this.legs[this.index]; }
  get destination() { return this.legs.at(-1)!.to; }
  get progress() { return (this.index + 1) + "/" + this.legs.length; }

  reachedGate(now: number) { this.waitingUntil = now + 5000; this.reachedAt = now; }
  timedOut(now: number) { return now >= this.waitingUntil; }

  /**
   * (G9.96) ทุกเฟรมระหว่างนำทาง · room = ตำแหน่งของเราที่ห้องยืนยันล่าสุด
   * rewalk = ห้องยังเห็นเรานอกวงประตู GATE_REWALK_MS หลังถึงในเครื่อง: เดินเข้าประตูใหม่ (ไม่เกิน GATE_REWALKS ครั้ง)
   * timeout = เหมือนเดิม (ถึงแล้ว 5 วินาทีไม่ได้ตั๋ว · ได้ตั๋วแล้ว 45 วินาทีไม่ถึงแมพ) · wait = ยังไม่ทำอะไร
   */
  gateStep(now: number, room: { x: number; y: number } | undefined): "wait" | "rewalk" | "timeout" {
    if (this.timedOut(now)) return "timeout";
    const leg = this.current;
    if (this.crossing || this.reachedAt === undefined || !leg || !room) return "wait";
    if (Math.hypot(room.x - leg.gate.x, room.y - leg.gate.y) <= leg.gate.radius - GATE_INSIDE_MARGIN) return "wait";
    if (now - this.reachedAt < GATE_REWALK_MS || this.rewalks >= GATE_REWALKS) return "wait";
    this.rewalks++;
    this.reachedAt = undefined;
    this.waitingUntil = Infinity;
    return "rewalk";
  }

  transfer(from: string, to: string, id: string, now: number): boolean {
    const leg = this.current;
    if (!leg || this.crossing || leg.from !== from || leg.to !== to || leg.gate.id !== id) return false;
    this.crossing = true;
    this.reachedAt = undefined;
    this.waitingUntil = now + 45000;
    return true;
  }

  arrive(map: string): "next" | "done" | "unexpected" {
    if (!this.crossing || this.current?.to !== map) return "unexpected";
    this.index++;
    this.crossing = false;
    this.waitingUntil = Infinity;
    this.reachedAt = undefined;
    this.rewalks = 0;
    return this.current ? "next" : "done";
  }
}
