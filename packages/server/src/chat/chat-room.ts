// ตะขอแชตของห้องแมพ (G11.4 · แชมป์ 16 ธ.ค. 2026) · ใช้ทั้ง FieldRoom และ TownRoom
// ห้องเรียก attachChatRoom(this) ใน onCreate และ detach() ใน onDispose เท่านั้น ไม่แตะ onJoin onLeave onDrop
// รับ C2S.chat* (ห้องที่ไม่มีตัวรับข้อความจะตัดการเชื่อมต่อ จึงต้องรับทุกห้อง) อ่านผู้ส่งและผู้รับจาก state.players ตอนส่ง
import { C2S } from "@upclass/shared";
import { getChatService, type ChatRoomLink, type ChatSeat, type ChatService } from "./chat-service.ts";

/** ส่วนของห้อง Colyseus ที่ตะขอใช้ (FieldRoom และ TownRoom มีครบ) */
export interface ChatHostRoom {
  roomId: string;
  state: { players: { forEach(cb: (p: { id: string; name: string; disconnected: boolean }, sessionId: string) => void): void } };
  clients: { getById(sessionId: string): { send(type: string, payload: unknown): void } | undefined };
  onMessage(type: string, cb: (client: { sessionId: string }, message: unknown) => unknown): unknown;
}

export interface ChatRoomHandle {
  readonly link: ChatRoomLink;
  detach(): void;
}

export function attachChatRoom(room: ChatHostRoom, service: ChatService = getChatService()): ChatRoomHandle {
  const link: ChatRoomLink = {
    get roomId() {
      return room.roomId;
    },
    seats(): Iterable<ChatSeat> {
      const out: ChatSeat[] = [];
      room.state.players.forEach((p, sessionId) => out.push({ sessionId, playerId: p.id, name: p.name, disconnected: p.disconnected }));
      return out;
    },
    send: (sessionId, type, payload) => room.clients.getById(sessionId)?.send(type, payload),
  };
  const guard = (what: string, fn: (sessionId: string, message: unknown) => void | Promise<void>) => (client: { sessionId: string }, message: unknown) => {
    try {
      // บล็อกและขอรายชื่อบล็อกรอที่บันทึก (G11.39) คืน Promise
      fn(client.sessionId, message)?.catch((err: unknown) => console.error(`[chat] ${what} ไม่สำเร็จ`, err));
    } catch (err) {
      console.error(`[chat] ${what} ไม่สำเร็จ`, err);
    }
  };
  room.onMessage(C2S.chatSend, guard("ส่งข้อความ", (id, m) => service.handleSend(link, id, m)));
  room.onMessage(C2S.chatBlock, guard("บล็อก", (id, m) => service.handleBlock(link, id, m)));
  room.onMessage(C2S.chatReport, guard("รายงาน", (id, m) => service.handleReport(link, id, m)));
  room.onMessage(C2S.chatSync, guard("ขอรายชื่อบล็อก", (id) => service.handleSync(link, id)));
  service.addRoom(link);
  return {
    link,
    detach() {
      service.removeRoom(link);
    },
  };
}
