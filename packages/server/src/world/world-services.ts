// ทางเรียกแมพล่าสุดและภารกิจจากห้องแมพ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)

import { S2C, type MapsSeenEvent, type QuestEvent, type SpotToSave, type WorldStore } from "@upclass/shared";
import { FIRST_STEPS_QUEST, QUESTS } from "@upclass/shared/data/quests.ts";
import { CLASS_PATH_MESSAGE, CLASS_PATH_QUEST_ID, CLASS_PATH_TALK_EVENT, type ClassPathView } from "@upclass/shared/data/class-path-quest.ts";
import { LEVEL30_GIFT_MESSAGE, type Level30GiftView } from "@upclass/shared/data/level30-gift.ts";
import { getServices } from "../services.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createMemoryWorldStore } from "./memory-world-store.ts";

/** ตัวในหน่วยความจำแยกตามชุดบริการ (เปลี่ยนชุดบริการ = เริ่มใหม่ ไม่มีแมพล่าสุดค้างข้ามเทสต์) */
let fallbacks = new WeakMap<object, WorldStore>();

/** ช่อง world ของบริการ ถ้าไม่มีใช้ตัวในหน่วยความจำของบริการชุดนั้น */
export function worldStore(): WorldStore {
  const services = getServices();
  if (services.world) return services.world;
  let store = fallbacks.get(services);
  if (!store) {
    store = createMemoryWorldStore();
    fallbacks.set(services, store);
  }
  return store;
}

/** ทดสอบเท่านั้น: ล้างตัวในหน่วยความจำทุกชุด */
export function resetMemoryWorldStore(): void {
  fallbacks = new WeakMap();
}

/** (G10.65 แชมป์) เซิร์ฟเวอร์บันทึกแล้วว่าคุยกับครูนาเดีย (แถวเดิมใน quest_progress) · อ่านไม่ได้ = โยนข้อผิดพลาดให้คนเรียกตัดสิน */
export async function classPathTalked(playerId: string): Promise<boolean> {
  const rows = await worldStore().getQuests(playerId);
  return (rows.find((r) => r.questId === CLASS_PATH_QUEST_ID)?.progress ?? 0) >= 1;
}

/** (G10.65) นับการคุยกับครู ครั้งเดียวต่อผู้เล่น (eventId เดิมนับซ้ำไม่ได้) */
export async function recordClassPathTalk(playerId: string): Promise<void> {
  await worldStore().advanceQuest({ playerId, questId: CLASS_PATH_QUEST_ID, eventId: CLASS_PATH_TALK_EVENT, goal: 1 });
}

/** จดแมพล่าสุดเมื่อผู้เล่นเข้าห้องแมพ ล้มเหลวแล้วแค่บันทึก log (ไม่ขวางการเล่น) · (G1.30) spot = จุดยืน ไม่ใส่ = ลืมจุดเดิม */
export async function recordArrival(playerId: string, mapId: string, spot?: SpotToSave): Promise<void> {
  try {
    await worldStore().setLastMap(playerId, mapId, spot);
  } catch (err) {
    console.error(`[world] จดแมพล่าสุดของ ${playerId} ไม่สำเร็จ`, err);
  }
}

/** (G9.107) แมพที่ผู้เล่นเคยไป · เมืองนับว่าเคยไปเสมอ */
export async function visitedMaps(playerId: string): Promise<Set<string>> {
  return new Set([TOWN_MAP_ID, ...(await worldStore().visitedMaps(playerId))]);
}

/**
 * (G9.107) บอกเครื่องผู้เล่นว่าเคยไปแมพไหนแล้ว ตอนเข้าห้องและต่อใหม่ · เรียกก่อนจดแมพล่าสุด จึงรู้ว่ามาครั้งแรก
 * อ่านไม่สำเร็จ = บันทึก log ไม่ส่ง (ไม่ขวางการเข้าห้อง) วาร์ปยังตรวจซ้ำที่ห้องเสมอ
 */
export async function sendVisitedMaps(client: { send(type: string, payload: unknown): void }, playerId: string, mapId: string): Promise<void> {
  try {
    const seen = await visitedMaps(playerId);
    const opened = seen.has(mapId) ? undefined : mapId;
    client.send(S2C.mapsSeen, { maps: [...seen.add(mapId)], ...(opened ? { opened } : {}) } satisfies MapsSeenEvent);
  } catch (err) {
    console.error(`[world] อ่านแมพที่เคยไปของ ${playerId} ไม่สำเร็จ`, err);
  }
}

/**
 * ส่งภารกิจทั้งหมดของผู้เล่น (S2C.quest) ตอนเข้าห้อง/ต่อใหม่ · ทุกห้องแมพใช้ชุดเดียวกัน
 * อ่านไม่สำเร็จ = บันทึก log ไม่ส่ง (ไม่ขวางการเข้าห้อง)
 */
export async function sendQuestSnapshot(
  client: { send(type: string, payload: unknown): void },
  playerId: string,
  room: string,
  /** (G10.2) แมพของห้องนี้ บทสอนคำนวณงานตามตำแหน่ง */
  mapId?: string,
): Promise<void> {
  try {
    client.send(S2C.quest, await questSnapshot(playerId));
    if(getServices().mainQuest)client.send("mainQuest",await getServices().mainQuest!.view(playerId));
    // (G10.65) คุยกับครูนาเดียแล้วหรือยัง: ตัวเก่าที่ถึง Lv 10 แล้วเห็นเควสทันทีเมื่อเข้าเกม
    client.send(CLASS_PATH_MESSAGE, { talked: await classPathTalked(playerId) } satisfies ClassPathView);
    // (G10.84) รับของขวัญ Lv 30 แล้วหรือยัง: ส่งทุกเลเวล ถึง 30 เมื่อไรเควสขึ้นทันที
    const gift = getServices().level30Gift;
    if (gift) client.send(LEVEL30_GIFT_MESSAGE, { claimed: await gift.claimed(playerId) } satisfies Level30GiftView);
    // (G10.2 แชมป์) บทสอนส่งพร้อมภารกิจตอนเข้าห้องและต่อใหม่ · ไม่มีบริการ = ไม่ส่ง (เครื่องผู้เล่นไม่แสดงตัวติดตาม)
    const tutorial = getServices().tutorial;
    if (tutorial && mapId) client.send(S2C.tutorial, await tutorial.view(playerId, mapId));
  } catch (err) {
    console.error(`[${room}] อ่านภารกิจไม่สำเร็จ`, err);
  }
}

/** ความคืบหน้าภารกิจทุกรายการใน QUESTS (ที่ยังไม่เริ่มเป็น 0) เรียงตาม QUESTS */
export async function questSnapshot(playerId: string): Promise<QuestEvent> {
  const saved = new Map((await worldStore().getQuests(playerId)).map((q) => [q.questId, q]));
  return {
    quests: QUESTS.filter((def) => !getServices().tutorial || def.id !== FIRST_STEPS_QUEST.id).map(
      (def) => saved.get(def.id) ?? { questId: def.id, progress: 0, goal: def.goal, completed: false },
    ),
  };
}
