// (G10.2 แชมป์ 16 ธ.ค. 2026) ตัวช่วยบทสอนที่ห้องเรียก · ห้องเรียกหลังทำรายการสำเร็จเท่านั้น (ไม่เคยทำให้รายการเดิมล้ม)
// - tutorialFact: ส่งข้อเท็จจริงที่ยืนยันแล้ว (สวม ซื้อ ย้ายแมพ ล่า เก็บ ขาย) ขั้นหรือตัวนับเปลี่ยน = ส่ง S2C.tutorial ให้ผู้เล่นคนนั้น
// - handleTutorialConfirm: C2S.tutorialConfirm (รับ/ส่งเควสที่เจ้าหน้าที่กิลด์) ตรวจขั้น ระยะ แล้วตอบ S2C.tutorialResult
import {
  S2C,
  type InventorySnapshot,
  type RejectedEvent,
  type TutorialConfirmFailReason,
  type TutorialConfirmMessage,
  type TutorialEvent,
  type TutorialPassed,
  type TutorialResult,
} from "@upclass/shared";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { TUTORIAL_CLERK_ID, type TutorialFact } from "@upclass/shared/data/tutorial.ts";
import { distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { getServices } from "../services.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import { isRequestId } from "../shop/shop-service.ts";
import {sendForgeCount} from "../main-quest/room-main-quest.ts";

interface Sender {
  send(type: string, payload: unknown): void;
}

/** ข้อความหลังผ่านขั้น: ยอดของขั้นที่เพิ่งผ่าน (V109c) และธง A เมื่อจบ */
function tutorialEvent(view: TutorialEvent, passed: TutorialPassed[], justFinished: boolean): TutorialEvent {
  const event: TutorialEvent = passed.length > 0 ? { ...view, passed } : view;
  return justFinished && view.step === "done" ? { ...event, justFinished: true } : event;
}

/** ข้อเท็จจริงจากห้อง → นับบทสอน · เงียบเมื่อไม่มีบริการหรือไม่เกี่ยวกับขั้นปัจจุบัน · บันทึกล้ม = ไม่นับ (ทำครั้งหน้าได้) */
export async function tutorialFact(client: Sender, playerId: string, fact: TutorialFact, room: string, mapId: string): Promise<void> {
  const services = getServices();
  const tutorial = services.tutorial;
  if (!tutorial) return;
  try {
    const r = await tutorial.apply(playerId, fact, mapId);
    if(fact.kind==="pickup")await sendForgeCount(client,playerId);
    if (r.kind !== "counted" && r.kind !== "advanced") return;
    if (r.kind === "advanced" && r.granted) client.send(S2C.inventory, await inventorySnapshot(services, playerId));
    client.send(S2C.tutorial, r.kind === "advanced" ? tutorialEvent(r.view, r.passed, r.completedNow) : r.view);
  } catch (err) {
    console.error(`[${room}] นับบทสอนไม่สำเร็จ`, err);
  }
}

function parse(raw: unknown): TutorialConfirmMessage | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { requestId, step } = raw as Record<string, unknown>;
  if (!isRequestId(requestId)) return null;
  if (step !== "join-guild" && step !== "report-guild") return null;
  return { requestId, step };
}

function reject(client: Sender, raw: unknown, reason: string) {
  const id = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
  const event: RejectedEvent = { reason };
  if (typeof id === "string") event.requestId = id.slice(0, 64);
  client.send(S2C.rejected, event);
}

/**
 * C2S.tutorialConfirm · ตำแหน่งที่ใช้ตรวจระยะคือตำแหน่งบนเซิร์ฟเวอร์ตอนได้รับคำขอ
 * ผ่านขั้นนี้ไปแล้ว (requestId เดิมหรือใหม่ หรือจากอีกหน้าต่าง) = ok โดยไม่ให้รางวัลซ้ำ (กันด้วยรายการในฐานข้อมูล ไม่ใช่ความจำของห้อง)
 */
export async function handleTutorialConfirm(
  client: Sender,
  raw: unknown,
  ctx: { playerId: string; mapId: string; position: Point; frozen: boolean; room: string },
): Promise<void> {
  const msg = parse(raw);
  if (!msg) return reject(client, raw, "bad-request");
  const answer = (ok: boolean, reason?: TutorialConfirmFailReason, inventory?: InventorySnapshot) => {
    const result: TutorialResult = { requestId: msg.requestId, step: msg.step, ok };
    if (reason) result.reason = reason;
    if (inventory) result.inventory = inventory;
    client.send(S2C.tutorialResult, result);
  };
  const services = getServices();
  const tutorial = services.tutorial;
  if (!tutorial) return answer(false, "unavailable");
  // ยืนยันซ้ำได้โดยไม่แจกของซ้ำ การเปิดหรือปิดหน้าต่างไม่รับหรือส่งเควสแทนผู้เล่น
  const passed = (v: TutorialEvent) => (msg.step === "join-guild" ? v.step !== "join-guild" : v.step === "done");
  try {
    const before = await tutorial.view(ctx.playerId, ctx.mapId);
    // ผ่านไปแล้ว: ตอบ ok ก่อนตรวจอย่างอื่น (ส่งซ้ำหลังต่อใหม่ได้ผลเดิมแม้ยืนที่อื่นแล้ว)
    if (passed(before)) return answer(true);
    if (before.step !== msg.step) return answer(false, "wrong-step");
    if (ctx.frozen) return answer(false, "transferring");
    const npc = NPC_BY_ID.get(TUTORIAL_CLERK_ID)!;
    if (distance(ctx.position, npc) > TALK_RANGE) return answer(false, "too-far");
    const r = await tutorial.apply(ctx.playerId, { kind: "confirm", step: msg.step }, ctx.mapId);
    if (r.kind === "bag-full") return answer(false, "bag-full");
    if (r.kind !== "advanced") {
      // อีกคำขอผ่านขั้นนี้ไปพร้อมกันพอดี
      return passed(await tutorial.view(ctx.playerId, ctx.mapId)) ? answer(true) : answer(false, "wrong-step");
    }
    const inventory = r.granted ? await inventorySnapshot(services, ctx.playerId) : undefined;
    answer(true, undefined, inventory);
    if (inventory) client.send(S2C.inventory, inventory);
    client.send(S2C.tutorial, tutorialEvent(r.view, r.passed, r.completedNow));
  } catch (err) {
    console.error(`[${ctx.room}] บทสอนบันทึกไม่สำเร็จ`, err);
    answer(false, "save-error");
  }
}
