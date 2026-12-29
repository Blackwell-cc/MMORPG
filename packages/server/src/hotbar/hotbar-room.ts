// (G2.26 แชมป์ 29 ธ.ค. 2026) จำแถบลัดของแต่ละตัวละคร · ห้องเมืองและทุ่งใช้ชุดเดียวกัน
// เขียนรวมครั้งเดียวต่อ SAVE_MS (ลากหลายช่องติดกันไม่เขียนทุกครั้ง) · ย้ายห้องก่อนเขียน = ห้องใหม่อ่านค่าที่รออยู่
import { C2S, S2C } from "@upclass/shared";
import { cleanHotbar, type HotbarEvent, type HotbarSave } from "@upclass/shared/hotbar.ts";
import { worldStore } from "../world/world-services.ts";

export const SAVE_MS = 400;
const waiting = new Map<string, { layout: HotbarSave; timer: ReturnType<typeof setTimeout> }>();

async function write(playerId: string): Promise<void> {
  const w = waiting.get(playerId);
  if (!w) return;
  clearTimeout(w.timer);
  waiting.delete(playerId);
  try {
    await worldStore().saveHotbar?.(playerId, JSON.stringify(w.layout));
  } catch (err) {
    console.error("[hotbar] จำแถบลัดไม่สำเร็จ", err);
  }
}

export interface HotbarHostRoom {
  state: { players: { get(sessionId: string): { id: string; disconnected: boolean } | undefined } };
  onMessage(type: string, cb: (client: { sessionId: string }, message: unknown) => unknown): unknown;
}

export function attachHotbarRoom(room: HotbarHostRoom): void {
  room.onMessage(C2S.hotbarSave, (client, message) => {
    const p = room.state.players.get(client.sessionId);
    const layout = cleanHotbar(message);
    if (!p?.id || p.disconnected || !layout) return;
    const w = waiting.get(p.id);
    if (w) w.layout = layout;
    else {
      const timer = setTimeout(() => void write(p.id), SAVE_MS);
      waiting.set(p.id, { layout, timer });
    }
  });
}

/** ส่งแถบที่จำไว้ตอนเข้าห้องและต่อใหม่ (หลัง S2C.growth หน้าเกมจึงรู้อาชีพแล้ว) · อ่านไม่ได้ = ไม่ส่ง หน้าเกมใช้ที่จำในเครื่อง */
export async function sendHotbar(client: { send(type: string, payload: unknown): void }, playerId: string): Promise<void> {
  try {
    const now = waiting.get(playerId)?.layout;
    const raw = now ? undefined : await worldStore().getHotbar?.(playerId);
    const layout = now ?? (raw ? cleanHotbar(JSON.parse(raw)) : undefined);
    client.send(S2C.hotbar, { ...(layout ? { layout } : {}) } satisfies HotbarEvent);
  } catch (err) {
    console.error("[hotbar] อ่านแถบลัดไม่สำเร็จ", err);
  }
}
