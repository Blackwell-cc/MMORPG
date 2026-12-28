// จุดเชื่อมแมพฝั่งเซิร์ฟเวอร์ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// ห้องแมพทุกห้องใช้ชุดเดียวกัน (TownRoom และ FieldRoom ต่อแล้ว ดูวิธีต่อท้ายไฟล์)
//   - checkLinks(player, layout): ผู้เล่นยืนในวงจุดเชื่อมที่มีปลายทางหรือไม่
//   - LinkWatcher: เรียกทุกรอบหลังเดิน ออกตั๋วเมื่อเดินเข้าวง แช่ผู้เล่นไว้จนตั๋วหมดอายุ
//     ต้องเดินออกจากวงก่อนจึงเข้าใหม่ได้ (มาถึงแล้วยืนในวงก็ไม่เด้งกลับ)
//   - placeArrival(): ห้องปลายทางใช้ตั๋วตอนผู้เล่นเข้า ได้จุดยืนที่ว่าง หรือ null = จุดเกิดปกติ

import type { TransferEvent } from "@upclass/shared";
import type { MapLayout, MapLink } from "@upclass/shared/data/maps.ts";
import { roomForMap } from "@upclass/shared/data/world.ts";
import { linkLayoutFor } from "./layouts.ts";
import { nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { clamp, type Point } from "@upclass/shared/rules/geometry.ts";
import { getTransferDesk, type RedeemResult, type TransferDesk } from "./transfer-desk.ts";

/** จุดเชื่อมที่ผู้เล่นยืนอยู่ในวง เฉพาะจุดที่มีปลายทาง (to ไม่ใช่ null) และมีห้องรองรับ */
export function checkLinks(player: Point, layout: Pick<MapLayout, "links">): MapLink | null {
  for (const link of layout.links ?? []) {
    if (link.to === null || roomForMap(link.to) === undefined) continue;
    if (Math.hypot(player.x - link.x, player.y - link.y) <= link.radius) return link;
  }
  return null;
}

/**
 * จุดยืนเมื่อมาถึงแมพปลายทางจากแมพ fromMapId: จุด arrive ของจุดเชื่อมในแมพปลายทางที่ชี้กลับไป fromMapId
 * ไม่มีจุดเชื่อมกลับ = จุดเกิดของแมพปลายทาง · ไม่รู้จักแมพปลายทาง = null (ห้องปลายทางใช้จุดเกิดเอง)
 */
export function arrivalPoint(destination: MapLayout | undefined, fromMapId: string): Point | null {
  if (!destination) return null;
  const back = destination.links?.find((l) => l.to === fromMapId);
  const p = back ? back.arrive : destination.spawn;
  return { x: p.x, y: p.y };
}

/**
 * (G9.98 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ตั๋วผ่านประตูหมดอายุโดยไม่ได้ย้าย (เข้าห้องปลายทางไม่สำเร็จ ผู้เล่นยังอยู่ห้องนี้):
 * ยืนในวงต่อ = ลองใหม่เองหลังพักเท่านี้ ไม่ต้องเดินออกจากวง (เดิมติดในวงจนเดินออก) · ยกเลิกเอง (cancel) และวาร์ปยังต้องเดินออกก่อน
 */
export const GATE_RETRY_MS = 2000;

interface WatchState {
  /** false = ยังยืนในวงจุดเชื่อม ต้องเดินออกก่อนจึงออกตั๋วได้ */
  armed: boolean;
  pending: TransferEvent | null;
  /** (G9.98) ตั๋วประตูไม่สำเร็จ: ยืนในวงต่อถึงเวลานี้ = ลองใหม่ · เดินออกจากวง = ไม่ต้องรอ */
  retryAt?: number;
}

/** ดูผู้เล่นทุกคนในห้อง 1 ห้องว่าเดินเข้าจุดเชื่อมหรือยัง */
export class LinkWatcher {
  readonly #players = new Map<string, WatchState>();

  constructor(
    readonly mapId: string,
    private readonly layout: Pick<MapLayout, "links">,
    private readonly desk: TransferDesk = getTransferDesk(),
    private readonly resolveLayout: (mapId: string) => MapLayout | undefined = linkLayoutFor,
  ) {}

  /** เรียกเมื่อผู้เล่นเกิดหรือมาถึง: ถ้ายืนในวงอยู่แล้ว ต้องเดินออกก่อน */
  arm(playerId: string, at: Point): void {
    this.#players.set(playerId, { armed: checkLinks(at, this.layout) === null, pending: null });
  }

  forget(playerId: string): void {
    this.#players.delete(playerId);
  }

  /** มีตั๋วที่ยังไม่หมดอายุ: ผู้เล่นยืนนิ่งรอเปลี่ยนห้อง */
  isFrozen(playerId: string, now: number): boolean {
    const p = this.#players.get(playerId)?.pending;
    return p !== null && p !== undefined && now < p.expiresAt;
  }

  /** ตั๋วที่ยังไม่หมดอายุ (ส่งซ้ำให้เครื่องที่หลุดแล้วต่อกลับมา) */
  pendingTransfer(playerId: string, now: number): TransferEvent | null {
    const p = this.#players.get(playerId)?.pending ?? null;
    return p && now < p.expiresAt ? { ...p } : null;
  }

  /**
   * (G8.18) วาร์ป: ออกตั๋วไปแมพ toMapId ที่จุดเกิด แล้วผู้เล่นยืนรอเปลี่ยนห้องเหมือนเดินเข้าประตู
   * คืน null ถ้าแมพไม่มีห้อง ถ้าอยู่ระหว่างรอตั๋วเดิม หรือเป็นแมพเดียวกับห้องนี้ (ยังไม่หักเงิน/ออกตั๋วอะไร)
   */
  warp(playerId: string, toMapId: string, now: number): TransferEvent | null {
    if (toMapId === this.mapId || this.isFrozen(playerId, now)) return null;
    const roomName = roomForMap(toMapId);
    const destination = this.resolveLayout(toMapId);
    if (!roomName || !destination) return null;
    const ticket = this.desk.issue({
      playerId,
      fromMapId: this.mapId,
      toMapId,
      linkId: "warp",
      arrive: arrivalPoint(destination, "__warp__"),
      now,
    });
    const s: WatchState = this.#players.get(playerId) ?? { armed: false, pending: null };
    s.armed = false;
    s.retryAt = undefined;
    s.pending = { ticket: ticket.id, fromMapId: this.mapId, toMapId, roomName, linkId: "warp", expiresAt: ticket.expiresAt };
    this.#players.set(playerId, s);
    return { ...s.pending };
  }

  /** (G9.115) ตั๋ววาร์ปที่จ่ายแล้วไม่ได้ใช้จนหมดอายุ (หรือถูกแทนด้วยใบใหม่): เรียก back ครั้งเดียว · ตั้งเวลาเองเพราะโต๊ะกวาดตั๋วเฉพาะตอนมีคนใช้ */
  whenUnused(transfer: TransferEvent, back: () => void): void {
    this.desk.whenUnused(transfer.ticket, back);
    setTimeout(() => this.desk.prune(transfer.expiresAt), this.desk.ttlMs + 1000).unref();
  }

  /** (G8.18) ยกเลิกตั๋วที่ออกไปแล้วแต่ยังไม่ได้ส่ง (วาร์ปแต่หักเหรียญไม่ผ่าน) */
  cancel(playerId: string): void {
    const s = this.#players.get(playerId);
    if (!s) return;
    s.pending = null;
    s.armed = false;
    s.retryAt = undefined; // (G9.98) ยกเลิกเอง: ไม่ลองใหม่เอง ต้องเดินออกแล้วเข้าใหม่
  }

  /** เรียกทุกรอบหลังขยับผู้เล่น คืนข้อความ transfer เมื่อเพิ่งออกตั๋ว (ส่งให้ผู้เล่นคนนั้น) */
  update(playerId: string, at: Point, now: number): TransferEvent | null {
    let s = this.#players.get(playerId);
    if (!s) {
      this.arm(playerId, at);
      s = this.#players.get(playerId)!;
    }
    if (s.pending) {
      if (now < s.pending.expiresAt) return null;
      // ตั๋วหมดอายุโดยไม่ได้ย้าย: เดินได้อีกครั้ง · (G9.98) ตั๋วประตู = ย้ายไม่สำเร็จ ยืนในวงต่อลองใหม่หลังพัก GATE_RETRY_MS
      //   ตั๋ววาร์ปไม่ลองที่ประตูเอง ต้องออกจากวงก่อนจึงขอใหม่
      s.retryAt = s.pending.linkId === "warp" ? undefined : now + GATE_RETRY_MS;
      s.pending = null;
      s.armed = false;
    }
    const link = checkLinks(at, this.layout);
    if (!link) {
      s.armed = true;
      s.retryAt = undefined;
      return null;
    }
    if (!s.armed) {
      if (s.retryAt === undefined || now < s.retryAt) return null;
      s.retryAt = undefined;
    }
    const toMapId = link.to!;
    const ticket = this.desk.issue({
      playerId,
      fromMapId: this.mapId,
      toMapId,
      linkId: link.id,
      arrive: arrivalPoint(this.resolveLayout(toMapId), this.mapId),
      now,
    });
    s.armed = false;
    s.pending = {
      ticket: ticket.id,
      fromMapId: this.mapId,
      toMapId,
      roomName: roomForMap(toMapId)!,
      linkId: link.id,
      expiresAt: ticket.expiresAt,
    };
    return { ...s.pending };
  }
}

/**
 * ห้องปลายทางใช้ตั๋วตอนผู้เล่นเข้า (เรียกครั้งเดียวต่อการเข้า หลังผ่านการตรวจ already-playing)
 * at = จุดยืนที่ว่างใกล้จุดมาถึงที่สุด · null = ใช้จุดเกิดปกติ (ไม่มีตั๋ว ตั๋วใช้ไม่ได้ หรือไม่รู้จุดมาถึง)
 */
export function placeArrival(input: {
  ticketId: unknown;
  playerId: string;
  mapId: string;
  now: number;
  world: CollisionWorld;
  radius: number;
  desk?: TransferDesk;
}): { at: Point | null; result: RedeemResult | null } {
  if (input.ticketId === undefined || input.ticketId === null) return { at: null, result: null };
  const desk = input.desk ?? getTransferDesk();
  const result = desk.redeem({ ticketId: input.ticketId, playerId: input.playerId, mapId: input.mapId, now: input.now });
  if (!result.ok || !result.ticket.arrive) return { at: null, result };
  const { world, radius } = input;
  const x = clamp(result.ticket.arrive.x, radius, world.width - radius);
  const y = clamp(result.ticket.arrive.y, radius, world.height - radius);
  return { at: nearestFree(world, x, y, radius), result };
}

/** อ่านตั๋วจากตัวเลือกตอนเข้าห้อง (checkJoinOptions ของลูกทีม ก ไม่ส่งช่องนี้ต่อ) ผิดรูปแบบ = ไม่มีตั๋ว */
export function readTransferTicket(options: unknown): string | null {
  if (typeof options !== "object" || options === null) return null;
  const t = (options as { transferTicket?: unknown }).transferTicket;
  return typeof t === "string" && t.length > 0 && t.length <= 64 ? t : null;
}

// ---------- วิธีต่อกับห้องแมพ (FieldRoom ต่อแล้ว 12 ธ.ค. · ห้องใหม่ทำแบบเดียวกัน) ----------
// 1. onCreate:       this.exits = new LinkWatcher(mapId, linkLayoutFor(mapId) ?? ผังของห้อง)
// 2. onAuth:         readTransferTicket(options) เก็บไว้กับ client.auth (checkJoinOptions ตัดช่องนี้ทิ้ง)
// 3. onJoin ตัวใหม่: placeArrival({ ticketId, playerId, mapId, now, world: ขอบชน, radius: PLAYER.bodyRadius })
//                    at ไม่ใช่ null ใช้แทนจุดเกิด · จากนั้น exits.arm(playerId, ตำแหน่ง) และ recordArrival(playerId, mapId)
//                    รับช่วงตัวละคร (หลุดแล้วเปิดหน้าใหม่) ไม่ใช้ตั๋ว ไม่ arm · ส่ง exits.pendingTransfer ซ้ำถ้ามี
// 4. ทุกรอบ:         ข้ามการเดินเมื่อ exits.isFrozen(playerId, now) · หลังเดิน exits.update(playerId, ตำแหน่ง, now)
//                    ได้ข้อความ → ส่ง S2C.transfer ให้ผู้เล่นคนนั้น และหยุดการเดิน
// 5. onReconnect:    exits.pendingTransfer(playerId, now) ไม่ใช่ null ส่ง S2C.transfer ซ้ำ
// 6. onLeave:        exits.forget(playerId) (เฉพาะออกจริง ไม่ใช่ตอนรับช่วงตัวละคร)
// 7. หัวหน้าเปิดใช้จริง: to: "town-01" ที่ town-gate (ทุ่ง) และ to: "meadow-01" ที่ meadow (ลานกิลด์)
