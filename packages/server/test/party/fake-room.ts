// ห้องปลอมของเทสต์ปาร์ตี้: อ่านที่นั่งจากรายการ เก็บทุกข้อความที่ส่ง · เจ้าของไฟล์: แชมป์ ทีม E
import type { PartyRoomLink, SeatView } from "../../src/party/party-service.ts";

interface Sent {
  sessionId: string;
  type: string;
  payload: any;
}

export class FakeRoom implements PartyRoomLink {
  readonly seatsBy = new Map<string, SeatView>();
  readonly sent: Sent[] = [];
  constructor(
    readonly roomId: string,
    private readonly map: string,
  ) {}
  mapId() {
    return this.map;
  }
  seats() {
    return this.seatsBy.values();
  }
  mp() {
    return { mp: 40, maxMp: 50 };
  }
  send(sessionId: string, type: string, payload: unknown) {
    this.sent.push({ sessionId, type, payload });
  }
  readonly marks = new Map<string, boolean>();
  mark(sessionId: string, inParty: boolean) {
    this.marks.set(sessionId, inParty);
  }
  join(playerId: string, name: string, sessionId = `${playerId}@${this.roomId}`): string {
    this.seatsBy.set(sessionId, { sessionId, playerId, name, level: 3, jobLevel: 1, hp: 100, maxHp: 120, disconnected: false, downAt: 0, x: 0, y: 0 });
    return sessionId;
  }
  leave(playerId: string) {
    for (const [sid, s] of this.seatsBy) if (s.playerId === playerId) this.seatsBy.delete(sid);
  }
  seatOf(playerId: string): SeatView {
    for (const s of this.seatsBy.values()) if (s.playerId === playerId) return s;
    throw new Error(`no seat ${playerId}`);
  }
  sid(playerId: string) {
    return this.seatOf(playerId).sessionId;
  }
  last<T>(playerId: string, type: string): T | undefined {
    const sid = this.sid(playerId);
    for (let i = this.sent.length - 1; i >= 0; i--) if (this.sent[i]!.sessionId === sid && this.sent[i]!.type === type) return this.sent[i]!.payload as T;
    return undefined;
  }
  all<T>(playerId: string, type: string): T[] {
    const sid = this.sid(playerId);
    return this.sent.filter((m) => m.sessionId === sid && m.type === type).map((m) => m.payload as T);
  }
}
