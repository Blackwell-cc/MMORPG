// ใช้ของ (ยา) ในห้องแมพ ทุ่งและเมืองใช้ชุดเดียวกัน · เจ้าของไฟล์: ลูกทีม ข (14 ธันวาคม 2026 ขั้น 3)
//
// C2S.useItem { requestId, stackId } → S2C.useItemResult (+ S2C.inventory เมื่อใช้สำเร็จครั้งแรก · ยา MP ส่ง S2C.growth รอบถัดไป)
// ลำดับตรวจ: requestId ผิดรูป (rejected "bad-request") → ไม่มีระบบใช้ของ (rejected "items-unavailable")
//   → คำขอใหม่ระหว่างถือตั๋วย้ายแมพ (rejected "transferring") → เคยใช้สำเร็จแล้ว (ผลเดิม repeated) → ล้มอยู่
//   → กองเป็นของเรา → เป็นยา → คูลดาวน์ของกลุ่ม → ค่าที่ฟื้นเต็มอยู่แล้ว (ไม่หักยา) → หักยาในฐานข้อมูล → ฟื้นทันที
//
// กันใช้ซ้ำ (แบบเดียวกับร้าน):
// 1. คำขอเดิมระหว่างทำหรือหลังเสร็จในห้องนี้ = งานเดียวกัน ฟื้นครั้งเดียว (จำ 64 คำขอที่สำเร็จล่าสุดต่อผู้เล่น)
// 2. ฐานข้อมูลจดคำขอที่สำเร็จพร้อมหักยาในรายการเดียว: ส่งซ้ำหลังห้องลืม ต่อใหม่ ย้ายห้อง ปิดเปิดเซิร์ฟเวอร์ = ผลเดิม ไม่หัก ไม่ฟื้นซ้ำ
// 3. ไม่สำเร็จไม่จด (ไม่มีอะไรเปลี่ยน) ส่ง requestId เดิมซ้ำหลังเหตุหายไปแล้วใช้ได้
//
// คูลดาวน์อยู่ในห้อง (ต่อใหม่ในห้องเดิมยังจำ) · ย้ายห้อง/เข้าเกมใหม่เริ่มนับใหม่ เพราะ HP และ MP ก็เต็มใหม่ทุกครั้งที่เข้าห้อง
// ตัวเลขยาทั้งหมดอยู่ shared/data/potions.ts (ชั่วคราว รอเจ้าของ)

import { REJECT_TRANSFERRING, S2C, type InventorySnapshot, type RejectedEvent, type UseItemFailReason, type UseItemResult } from "@upclass/shared";
import { potionOf, type PotionDef } from "@upclass/shared/data/potions.ts";
import { getServices } from "../services.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { MAX_REQUEST_ID_LENGTH } from "../loot/rules.ts";
import type { GrowthSeat } from "../growth/room-growth.ts";
import type { ItemLedger, UseRecord } from "../persistence/types.ts";

/** จำงานใช้ของล่าสุดต่อผู้เล่นไม่เกินเท่านี้ (เหมือนร้านและระบบเติบโต) */
const JOB_MEMORY = 64;

/** เหตุใน S2C.rejected เมื่อบริการไม่มีช่อง items */
export const REJECT_ITEMS_UNAVAILABLE = "items-unavailable";

type Sendable = { send(type: string, payload: unknown): void };

/** ส่วนของคำตอบที่ตัดสินแล้ว · ค่าปัจจุบัน (HP MP คูลดาวน์ กระเป๋า) เติมตอนตอบทุกครั้ง */
type UsePayload = Omit<UseItemResult, "cooldownMs" | "hp" | "maxHp" | "mp" | "maxMp" | "inventory" | "repeated">;

interface Decided {
  payload: UsePayload;
  /** ผลนี้มาจากคำขอที่สำเร็จไปก่อนแล้ว (ฐานข้อมูลตอบ) ไม่ได้ใช้ในงานนี้ */
  repeated: boolean;
}

/** การใช้ของของผู้เล่น 1 คนในห้อง (ห้องเก็บไว้ใน runtime · เปิดหน้าใหม่ในห้องเดิมยังเป็นตัวเดิม) */
export class ItemSeat {
  /** งานใช้ของต่อ requestId */
  readonly jobs = new Map<string, Promise<Decided>>();
  /** กลุ่มคูลดาวน์ → เวลาเซิร์ฟเวอร์ที่ใช้ได้อีก */
  readonly readyAt = new Map<string, number>();

  /** อีกกี่มิลลิวินาทีกลุ่มนี้ใช้ได้ (0 = ใช้ได้แล้ว) */
  cooldownLeft(group: string | undefined, now: number): number {
    if (group === undefined) return 0;
    return Math.max(0, (this.readyAt.get(group) ?? 0) - now);
  }

  /** งานที่ค้างทั้งหมด (ไม่ล้ม) ห้องรอก่อนปล่อยตัวละคร */
  settle(): Promise<void> {
    return Promise.allSettled([...this.jobs.values()]).then(() => {});
  }
}

export interface UseItemContext {
  playerId: string;
  /** ตัวละครตอนนี้ อ่านใหม่ทุกครั้ง (เปิดหน้าใหม่แล้วห้องสร้างวัตถุสถานะใหม่) · ไม่อยู่ในห้องแล้ว = undefined */
  body: () => { hp: number; maxHp: number } | undefined;
  /** มานาอยู่ที่นี่ (ยา MP เพิ่มแล้ว markDirty ห้องส่ง S2C.growth รอบถัดไป) */
  growth: GrowthSeat;
  /** นาฬิกาเซิร์ฟเวอร์ของห้อง (ms) */
  now: () => number;
  /** ถือตั๋วย้ายแมพอยู่ = ไม่รับคำขอใหม่ */
  frozen: boolean;
  /** ชื่อห้องสำหรับ log */
  room: string;
}

/** requestId ที่ส่งกลับในคำปฏิเสธ (ตัดไม่เกินความยาวสูงสุด · ว่างหรือไม่ใช่ข้อความ = ไม่ส่งกลับ) */
const requestIdOf = (raw: unknown): string | undefined => {
  const id = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  return typeof id === "string" && id.length > 0 ? id.slice(0, MAX_REQUEST_ID_LENGTH) : undefined;
};

/** รับ C2S.useItem แล้วตอบเจ้าของตัวละคร */
export async function handleUseItem(client: Sendable, seat: ItemSeat, raw: unknown, ctx: UseItemContext): Promise<void> {
  const requestId = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  if (!isRequestId(requestId)) return reject(client, requestIdOf(raw), "bad-request");
  const ledger = getServices().items;
  if (!ledger) return reject(client, requestId, REJECT_ITEMS_UNAVAILABLE);
  let job = seat.jobs.get(requestId);
  const first = !job;
  if (!job) {
    if (ctx.frozen) return reject(client, requestId, REJECT_TRANSFERRING);
    const fresh = decideUse(seat, raw as Record<string, unknown>, requestId, ctx, ledger);
    job = fresh;
    seat.jobs.set(requestId, fresh);
    if (seat.jobs.size > JOB_MEMORY) seat.jobs.delete(seat.jobs.keys().next().value!);
    // ไม่สำเร็จหรือบันทึกพัง = ไม่จำ (ส่งซ้ำแล้วตัดสินใหม่ เหมือนฐานข้อมูลที่จดเฉพาะคำขอที่สำเร็จ)
    const forget = () => {
      if (seat.jobs.get(requestId) === fresh) seat.jobs.delete(requestId);
    };
    fresh.then((d) => {
      if (!d.payload.ok) forget();
    }, forget);
  }
  try {
    const decided = await job;
    const inventory: InventorySnapshot = { stacks: await getServices().save.getInventory(ctx.playerId) };
    const now = ctx.now();
    const body = ctx.body();
    const result: UseItemResult = {
      ...decided.payload,
      cooldownMs: seat.cooldownLeft(decided.payload.cooldownGroup, now),
      hp: body?.hp ?? 0,
      maxHp: body?.maxHp ?? 0,
      mp: ctx.growth.mp,
      maxMp: ctx.growth.maxMp,
      inventory,
    };
    // คำตอบที่สองขึ้นไปของคำขอที่สำเร็จ หรือผลที่ฐานข้อมูลจำไว้ = ไม่ได้ใช้ซ้ำ
    if (decided.payload.ok && (!first || decided.repeated)) result.repeated = true;
    client.send(S2C.useItemResult, result);
    if (first && decided.payload.ok && !decided.repeated) client.send(S2C.inventory, inventory);
  } catch (err) {
    console.error(`[${ctx.room}] ใช้ของไม่สำเร็จ (ระบบบันทึก)`, err);
    reject(client, requestId, "save-error");
  }
}

async function decideUse(seat: ItemSeat, raw: Record<string, unknown>, requestId: string, ctx: UseItemContext, ledger: ItemLedger): Promise<Decided> {
  const stackId = typeof raw.stackId === "string" ? raw.stackId.slice(0, MAX_REQUEST_ID_LENGTH) : "";
  const fail = (reason: UseItemFailReason, potion?: PotionDef, itemTypeId?: string): Decided => ({
    payload: { requestId, ok: false, reason, stackId, ...about(potion, itemTypeId), restored: 0 },
    repeated: false,
  });
  const done = (record: UseRecord, restored: number, repeated: boolean): Decided => ({
    payload: { requestId, ok: true, stackId: record.stackId, ...about(potionOf(record.itemTypeId), record.itemTypeId), restored },
    repeated,
  });

  const stored = await ledger.findUse(ctx.playerId, requestId);
  if (stored) return done(stored, 0, true);
  if (!alive(ctx)) return fail("dead");
  if (!isRequestId(raw.stackId)) return fail("stack-not-found");
  const stack = (await getServices().save.getInventory(ctx.playerId)).find((s) => s.stackId === stackId);
  if (!stack || stack.qty < 1) return fail("stack-not-found");
  const potion = potionOf(stack.itemTypeId);
  if (!potion) return fail("not-usable", undefined, stack.itemTypeId);

  // ตรวจตัวละครอีกครั้งหลังรออ่านกระเป๋า แล้วตรวจ จอง คูลดาวน์ในจังหวะเดียว (ไม่มี await คั่น คำขออื่นแทรกไม่ได้)
  const body = ctx.body();
  if (!body || body.hp <= 0) return fail("dead", potion);
  const now = ctx.now();
  const group = potion.cooldownGroup;
  const before = seat.readyAt.get(group);
  if (before !== undefined && now < before) return fail("cooldown", potion);
  const [current, max] = potion.restores === "hp" ? [body.hp, body.maxHp] : [ctx.growth.mp, ctx.growth.maxMp];
  if (current >= max) return fail("already-full", potion);
  const until = now + potion.cooldownMs;
  seat.readyAt.set(group, until);
  const release = () => {
    if (seat.readyAt.get(group) !== until) return;
    if (before === undefined) seat.readyAt.delete(group);
    else seat.readyAt.set(group, before);
  };

  let out: Awaited<ReturnType<ItemLedger["commitUse"]>>;
  try {
    out = await ledger.commitUse({ requestId, playerId: ctx.playerId, stackId, itemTypeId: potion.itemTypeId });
  } catch (err) {
    release();
    throw err;
  }
  if ("reason" in out) {
    release();
    return fail(out.reason, potion);
  }
  if (out.repeated) {
    // คำขอเดียวกันสำเร็จจากที่อื่นระหว่างรอ (เช่นห้องเก่าที่ยังบันทึกอยู่) ห้องนี้ไม่ฟื้นซ้ำ
    release();
    return done(out.record, 0, true);
  }
  return done(out.record, restore(potion, ctx), false);
}

/** ฟื้นตามยา (หลังหักยาในฐานข้อมูลแล้ว) คืนจำนวนที่ฟื้นจริง · ล้มระหว่างรอบันทึก = ไม่ฟื้น HP (ยาถูกใช้ไปแล้ว) */
function restore(potion: PotionDef, ctx: UseItemContext): number {
  if (potion.restores === "hp") {
    const body = ctx.body();
    if (!body || body.hp <= 0) return 0;
    const before = body.hp;
    body.hp = Math.min(body.maxHp, body.hp + potion.amount);
    return body.hp - before;
  }
  const seat = ctx.growth;
  const before = seat.mp;
  seat.mp = Math.min(seat.maxMp, seat.mp + potion.amount);
  if (seat.mp !== before) seat.markDirty();
  return seat.mp - before;
}

function alive(ctx: UseItemContext): boolean {
  const body = ctx.body();
  return body !== undefined && body.hp > 0;
}

/** ช่องที่รู้เกี่ยวกับของในกอง (ใส่เฉพาะที่มีค่า) */
function about(potion: PotionDef | undefined, itemTypeId: string | undefined): Pick<UseItemResult, "itemTypeId" | "restores" | "cooldownGroup"> {
  const out: Pick<UseItemResult, "itemTypeId" | "restores" | "cooldownGroup"> = {};
  const id = potion?.itemTypeId ?? itemTypeId;
  if (id !== undefined) out.itemTypeId = id;
  if (potion) {
    out.restores = potion.restores;
    out.cooldownGroup = potion.cooldownGroup;
  }
  return out;
}

function reject(client: Sendable, requestId: string | undefined, reason: string): void {
  const payload: RejectedEvent = { reason };
  if (requestId !== undefined) payload.requestId = requestId;
  client.send(S2C.rejected, payload);
}
