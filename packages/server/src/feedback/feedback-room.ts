// (G17.32 แชมป์ ทีม G 22 ธ.ค. 2026) ตะขอความเห็นของห้องแมพ · FieldRoom เรียก attachFeedbackRoom(this) ใน onCreate บรรทัดเดียว
// อ่านผู้ส่งจาก state.players ของ sessionId ตอนส่ง (ชื่อ เลเวล ตำแหน่ง อาชีพ) และแมพจาก state.mapId · ไม่เชื่อค่าจากเครื่องผู้เล่น
import { C2S, S2C } from "@upclass/shared";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { getFeedbackService, type FeedbackSeat, type FeedbackService } from "./feedback-service.ts";

interface SeatState {
  id: string;
  name: string;
  disconnected: boolean;
  level: number;
  x: number;
  y: number;
  novice?: boolean;
  mageTrial?: boolean;
  archerTrial?: boolean;
}

/** ส่วนของห้อง Colyseus ที่ตะขอใช้ (FieldRoom มีครบ) */
export interface FeedbackHostRoom {
  state: { mapId: string; players: { get(sessionId: string): SeatState | undefined } };
  clients: { getById(sessionId: string): { send(type: string, payload: unknown): void } | undefined };
  onMessage(type: string, cb: (client: { sessionId: string }, message: unknown) => unknown): unknown;
}

export function feedbackSeatOf(room: FeedbackHostRoom, sessionId: string): FeedbackSeat | undefined {
  const p = room.state.players.get(sessionId);
  if (!p || p.disconnected || !p.id) return undefined;
  return { playerId: p.id, name: p.name, classId: equipmentClassOf(p), level: p.level, mapId: room.state.mapId, x: p.x, y: p.y };
}

export function attachFeedbackRoom(room: FeedbackHostRoom, service: FeedbackService = getFeedbackService()): void {
  room.onMessage(C2S.feedbackSend, (client, message) => {
    const reply = (r: unknown) => room.clients.getById(client.sessionId)?.send(S2C.feedbackResult, r);
    service.handle(feedbackSeatOf(room, client.sessionId), message, reply).catch((err: unknown) => console.error("[feedback] รับความเห็นไม่สำเร็จ", err));
  });
}
