// ช่องปาร์ตี้ของแชต (G11.4) ใช้สมาชิกจริงของบริการปาร์ตี้ G11.2 (ทีม E) · แชมป์ 16 ธ.ค. 2026
// ตั้งปาร์ตี้ด้วย PartyService ตัวจริง (ห้องปลอม) แล้วส่งแชตช่องปาร์ตี้ผ่าน LIVE_PARTY_LOOKUP
import { test } from "node:test";
import assert from "node:assert/strict";
import { S2C, type ChatEvent, type ChatResult, type PartyInvitesEvent } from "@upclass/shared";
import { ChatService, LIVE_PARTY_LOOKUP, type ChatRoomLink } from "../../src/chat/chat-service.ts";
import { PartyService, resetPartyService, type PartyRoomLink, type SeatView } from "../../src/party/party-service.ts";

test("ช่องปาร์ตี้: ได้เฉพาะสมาชิกปาร์ตี้จริง · คนนอกไม่ได้ · ไม่มีปาร์ตี้ = no-party · ออกจากปาร์ตี้แล้วไม่ได้อีก", () => {
  const seats: SeatView[] = [];
  const sent: Array<{ sessionId: string; type: string; payload: any }> = [];
  const join = (playerId: string, name: string) =>
    seats.push({ sessionId: `s-${playerId}`, playerId, name, level: 3, jobLevel: 1, hp: 100, maxHp: 100, disconnected: false, downAt: 0, x: 0, y: 0 });
  join("a", "Mali");
  join("b", "Rin");
  join("c", "นอกปาร์ตี้");
  const partyRoom: PartyRoomLink = { roomId: "field-1", mapId: () => "meadow-01", seats: () => seats.values(), mp: () => ({ mp: 1, maxMp: 1 }), send: (sessionId, type, payload) => sent.push({ sessionId, type, payload }) };
  let n = 0;
  const party = resetPartyService(new PartyService({ autoPump: false, newId: () => `id${++n}` }));
  try {
    party.addRoom(partyRoom);
    party.handle("invite", partyRoom, "s-a", { requestId: "p1", targetId: "b" });
    const inv = [...sent].reverse().find((m) => m.sessionId === "s-b" && m.type === S2C.partyInvites)!.payload as PartyInvitesEvent;
    party.handle("answer", partyRoom, "s-b", { requestId: "p2", inviteId: inv.invites.at(-1)!.inviteId, accept: true });
    assert.ok(party.partyIdOf("a") && party.partyIdOf("a") === party.partyIdOf("b"), "a กับ b อยู่ปาร์ตี้เดียวกัน");

    const chatSent: Array<{ sessionId: string; type: string; payload: any }> = [];
    const chatRoom: ChatRoomLink = { roomId: "field-1", seats: () => seats, send: (sessionId, type, payload) => chatSent.push({ sessionId, type, payload }) };
    let t = 1_000_000;
    const chat = new ChatService({ now: () => (t += 1000), party: LIVE_PARTY_LOOKUP });
    chat.addRoom(chatRoom);
    const got = (sid: string) => chatSent.filter((m) => m.sessionId === sid && m.type === S2C.chat).map((m) => m.payload as ChatEvent);
    const result = (sid: string) => chatSent.filter((m) => m.sessionId === sid && m.type === S2C.chatResult).at(-1)!.payload as ChatResult;

    chat.handleSend(chatRoom, "s-a", { requestId: "c1", channel: "party", text: "ไปบอสกัน" });
    assert.equal(result("s-a").ok, true);
    assert.deepEqual([got("s-a").length, got("s-b").length, got("s-c").length], [1, 1, 0]);

    chat.handleSend(chatRoom, "s-c", { requestId: "c2", channel: "party", text: "ขอเข้าด้วย" });
    assert.equal(result("s-c").reason, "no-party");

    party.handle("leave", partyRoom, "s-b", { requestId: "p3" });
    chat.handleSend(chatRoom, "s-a", { requestId: "c3", channel: "party", text: "เหลือคนเดียว" });
    assert.equal(got("s-b").length, 1, "ออกแล้วไม่ได้ข้อความปาร์ตี้ใหม่");
  } finally {
    resetPartyService();
  }
});
