// บริการปาร์ตี้กลาง (G11.2) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ห้องปลอมสองห้อง (เมือง ทุ่ง) อ่านที่นั่งจากรายการ เก็บทุกข้อความที่ส่ง · นาฬิกาเดินเอง
import { test } from "node:test";
import assert from "node:assert/strict";
import { S2C, type PartyEvent, type PartyInvitesEvent, type PartyResult, type PartySnapshot } from "@upclass/shared";
import { PARTY } from "@upclass/shared/data/party.ts";
import { PARTY_ASK_AGAIN_MS, PartyService, type PartyRoomLink, type SeatView } from "../../src/party/party-service.ts";

interface Sent {
  sessionId: string;
  type: string;
  payload: any;
}

class FakeRoom implements PartyRoomLink {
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

function setup() {
  const clock = { t: 1_000_000 };
  let n = 0;
  const blocked = new Set<string>();
  const service = new PartyService({ now: () => clock.t, autoPump: false, newId: () => `id${++n}`, blocks: { isBlocked: (o, t) => blocked.has(`${o}>${t}`) } });
  const town = new FakeRoom("town-1", "town-01");
  const field = new FakeRoom("field-1", "meadow-01");
  service.addRoom(town);
  service.addRoom(field);
  let req = 0;
  const ask = (room: FakeRoom, playerId: string, action: Parameters<PartyService["handle"]>[0], body: Record<string, unknown> = {}, requestId = `r${++req}`): PartyResult => {
    service.handle(action, room, room.sid(playerId), { requestId, ...body });
    const res = room.last<PartyResult>(playerId, S2C.partyResult)!;
    assert.equal(res.requestId, requestId);
    return res;
  };
  return { clock, service, town, field, ask, blocked };
}

/** a ชวน b แล้ว b ตอบรับ · คืนรหัสปาร์ตี้ */
function pair(s: ReturnType<typeof setup>, room: FakeRoom, a: string, b: string): string {
  assert.equal(s.ask(room, a, "invite", { targetId: b }).ok, true);
  const inv = room.last<PartyInvitesEvent>(b, S2C.partyInvites)!.invites.at(-1)!;
  assert.equal(s.ask(room, b, "answer", { inviteId: inv.inviteId, accept: true }).ok, true);
  return s.service.partyIdOf(a)!;
}

test("ตั้งปาร์ตี้: ผู้ตั้งเป็นหัวหน้า ได้ S2C.party ทันที · ตั้งซ้ำ = in-party · requestId เดิมได้ผลเดิมไม่ทำซ้ำ", () => {
  const s = setup();
  s.town.join("a", "Mali");
  const res = s.ask(s.town, "a", "create", {}, "same");
  assert.deepEqual(res, { requestId: "same", action: "create", ok: true });
  const snap = s.town.last<PartySnapshot>("a", S2C.party)!;
  assert.equal(snap.party?.leaderId, "a");
  assert.equal(snap.party?.members.length, 1);
  assert.equal(snap.party?.members[0]?.mp, 40);
  assert.deepEqual(snap.party?.rules, { exp: "equal", loot: "personal", version: 1 });
  // ส่งซ้ำ requestId เดิม: ผลเดิม (ok) ไม่ใช่ in-party
  const again = s.ask(s.town, "a", "create", {}, "same");
  assert.deepEqual(again, res);
  assert.equal(s.ask(s.town, "a", "create").reason, "in-party");
  // ไม่มี requestId = bad-request ไม่ทำอะไร
  s.service.handle("leave", s.town, s.town.sid("a"), {});
  assert.equal(s.town.last<PartyResult>("a", S2C.partyResult)?.reason, "bad-request");
  assert.ok(s.service.partyIdOf("a"));
});

test("ชวนโดยไม่มีปาร์ตี้: ตอบรับแล้วตั้งปาร์ตี้ให้ผู้ชวนเป็นหัวหน้า · ทั้งคู่ได้สถานะ · ผู้ชวนได้ข่าว joined", () => {
  const s = setup();
  s.town.join("a", "Mali");
  s.field.join("b", "Rin");
  // ชวนข้ามแมพได้ (คนละห้อง)
  assert.equal(s.ask(s.town, "a", "invite", { targetName: "  rin " }).ok, true);
  const invites = s.field.last<PartyInvitesEvent>("b", S2C.partyInvites)!.invites;
  assert.equal(invites.length, 1);
  assert.equal(invites[0]!.fromName, "Mali");
  assert.equal(invites[0]!.mapId, "town-01");
  assert.deepEqual(invites[0]!.members, ["Mali"]);
  assert.equal(s.service.partyIdOf("a"), undefined, "ยังไม่ตั้งปาร์ตี้จนกว่าจะตอบรับ");
  assert.equal(s.ask(s.field, "b", "answer", { inviteId: invites[0]!.inviteId, accept: true, rulesVersion: 1 }).ok, true);
  const pid = s.service.partyIdOf("a");
  assert.ok(pid);
  assert.equal(s.service.partyIdOf("b"), pid);
  const view = s.field.last<PartySnapshot>("b", S2C.party)!.party!;
  assert.equal(view.leaderId, "a");
  assert.deepEqual(view.members.map((m) => [m.name, m.mapId, m.online]), [["Mali", "town-01", true], ["Rin", "meadow-01", true]]);
  assert.deepEqual(s.town.last<PartyEvent>("a", S2C.partyEvent), { kind: "joined", name: "Rin" });
  assert.deepEqual(s.field.last<PartyInvitesEvent>("b", S2C.partyInvites)!.invites, [], "คำเชิญหายจากรายการ");
});

test("ชวนผิด: ไม่ออนไลน์ ชื่อซ้ำ ตัวเอง อยู่ปาร์ตี้แล้ว ชวนซ้ำ คำขอเสีย · สมาชิกที่ไม่ใช่หัวหน้าชวนไม่ได้", () => {
  const s = setup();
  s.town.join("a", "Mali");
  s.town.join("b", "Rin");
  s.field.join("c", "Kai");
  s.field.join("d", "kai");
  assert.equal(s.ask(s.town, "a", "invite", { targetName: "Nobody" }).reason, "not-online");
  assert.equal(s.ask(s.town, "a", "invite", { targetName: "KAI" }).reason, "ambiguous-name");
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "a" }).reason, "self");
  assert.equal(s.ask(s.town, "a", "invite", {}).reason, "bad-request");
  assert.equal(s.ask(s.town, "a", "invite", { targetName: "x".repeat(PARTY.nameMaxLength + 1) }).reason, "bad-request");
  pair(s, s.town, "a", "b");
  assert.equal(s.ask(s.town, "b", "invite", { targetId: "c" }).reason, "not-leader");
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "b" }).reason, "target-in-party");
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "c" }).ok, true);
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "c" }).reason, "already-invited");
  // คนออฟไลน์ (หลุด) ชวนไม่ได้
  s.field.seatOf("d").disconnected = true;
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "d" }).reason, "not-online");
  // ห้ามตอบคำเชิญของคนอื่น
  const invC = s.field.last<PartyInvitesEvent>("c", S2C.partyInvites)!.invites[0]!;
  assert.equal(s.ask(s.town, "b", "answer", { inviteId: invC.inviteId, accept: true }).reason, "invite-gone");
  assert.equal(s.ask(s.town, "a", "answer", { inviteId: "nope", accept: true }).reason, "invite-gone");
});

test("ปฏิเสธ: ผู้ชวนได้ข่าว declined · หมดอายุ: ผู้ชวนได้ข่าว expired ตอบรับไม่ได้", () => {
  const s = setup();
  s.town.join("a", "Mali");
  s.town.join("b", "Rin");
  s.town.join("c", "Kai");
  s.ask(s.town, "a", "invite", { targetId: "b" });
  const invB = s.town.last<PartyInvitesEvent>("b", S2C.partyInvites)!.invites[0]!;
  assert.equal(s.ask(s.town, "b", "answer", { inviteId: invB.inviteId, accept: false }).ok, true);
  assert.deepEqual(s.town.last<PartyEvent>("a", S2C.partyEvent), { kind: "declined", name: "Rin" });
  assert.equal(s.service.partyIdOf("a"), undefined);

  s.ask(s.town, "a", "invite", { targetId: "c" });
  const invC = s.town.last<PartyInvitesEvent>("c", S2C.partyInvites)!.invites[0]!;
  assert.equal(invC.expiresAt, s.clock.t + PARTY.inviteTtlMs);
  s.clock.t += PARTY.inviteTtlMs;
  assert.equal(s.ask(s.town, "c", "answer", { inviteId: invC.inviteId, accept: true }).reason, "invite-expired");
  s.ask(s.town, "a", "invite", { targetId: "c" });
  s.clock.t += PARTY.inviteTtlMs;
  s.service.pump();
  assert.deepEqual(s.town.last<PartyEvent>("a", S2C.partyEvent), { kind: "expired", name: "Kai" });
  assert.deepEqual(s.town.last<PartyInvitesEvent>("c", S2C.partyInvites)!.invites, []);
});

test("เต็ม 5 คน: คำเชิญที่ค้างนับเป็นที่นั่ง · เข้าคนที่ 5 แล้วคำเชิญที่ค้างยกเลิก", () => {
  const s = setup();
  for (const id of ["a", "b", "c", "d", "e", "f"]) s.town.join(id, id.toUpperCase());
  pair(s, s.town, "a", "b");
  pair(s, s.town, "a", "c");
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "d" }).ok, true);
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "e" }).ok, true);
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "f" }).reason, "full", "3 คน + ค้าง 2 = 5");
  const view = s.town.last<PartySnapshot>("a", S2C.party)!.party!;
  assert.deepEqual(view.pending.map((p) => p.name), ["D", "E"]);
  const invD = s.town.last<PartyInvitesEvent>("d", S2C.partyInvites)!.invites[0]!;
  assert.deepEqual(invD.members, ["A", "B", "C"]);
  assert.equal(s.ask(s.town, "d", "answer", { inviteId: invD.inviteId, accept: true }).ok, true);
  const invE = s.town.last<PartyInvitesEvent>("e", S2C.partyInvites)!.invites[0]!;
  assert.equal(s.ask(s.town, "e", "answer", { inviteId: invE.inviteId, accept: true }).ok, true);
  assert.equal(s.town.last<PartySnapshot>("a", S2C.party)!.party!.members.length, 5);
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "f" }).reason, "full");
});

test("เชิญออก โอนหัวหน้า: เฉพาะหัวหน้า · คนถูกเชิญออกได้ข่าว kicked และสถานะว่าง · โอนให้คนออฟไลน์ไม่ได้", () => {
  const s = setup();
  for (const id of ["a", "b", "c"]) s.town.join(id, id.toUpperCase());
  pair(s, s.town, "a", "b");
  pair(s, s.town, "a", "c");
  assert.equal(s.ask(s.town, "b", "kick", { targetId: "c" }).reason, "not-leader");
  assert.equal(s.ask(s.town, "b", "lead", { targetId: "b" }).reason, "not-leader");
  assert.equal(s.ask(s.town, "a", "kick", { targetId: "a" }).reason, "self");
  assert.equal(s.ask(s.town, "a", "kick", { targetId: "zz" }).reason, "not-member");
  assert.equal(s.ask(s.town, "a", "kick", { targetId: "c" }).ok, true);
  assert.deepEqual(s.town.last<PartyEvent>("c", S2C.partyEvent), { kind: "kicked", name: "C", you: true });
  assert.deepEqual(s.town.last<PartySnapshot>("c", S2C.party), { party: null });
  assert.deepEqual(s.town.last<PartyEvent>("b", S2C.partyEvent), { kind: "kicked", name: "C" });
  assert.equal(s.service.partyIdOf("c"), undefined);

  s.town.seatOf("b").disconnected = true;
  s.clock.t += PARTY.travelGraceMs + 1;
  s.service.pump();
  assert.equal(s.ask(s.town, "a", "lead", { targetId: "b" }).reason, "not-online");
  s.town.seatOf("b").disconnected = false;
  s.service.pump();
  assert.equal(s.ask(s.town, "a", "lead", { targetId: "b" }).ok, true);
  assert.deepEqual(s.town.last<PartyEvent>("b", S2C.partyEvent), { kind: "leader", name: "B", you: true });
  assert.equal(s.town.last<PartySnapshot>("a", S2C.party)!.party!.leaderId, "b");
  assert.equal(s.ask(s.town, "a", "kick", { targetId: "b" }).reason, "not-leader");
});

test("ออกจากปาร์ตี้: หัวหน้าออก ตำแหน่งไปคนถัดไป · เหลือคนเดียวออก = ยุบ", () => {
  const s = setup();
  for (const id of ["a", "b", "c"]) s.town.join(id, id.toUpperCase());
  pair(s, s.town, "a", "b");
  pair(s, s.town, "a", "c");
  assert.equal(s.ask(s.town, "a", "leave").ok, true);
  assert.deepEqual(s.town.last<PartySnapshot>("a", S2C.party), { party: null });
  const view = s.town.last<PartySnapshot>("b", S2C.party)!.party!;
  assert.equal(view.leaderId, "b");
  assert.deepEqual(view.members.map((m) => m.playerId), ["b", "c"]);
  assert.equal(s.ask(s.town, "a", "leave").reason, "not-in-party");
  s.ask(s.town, "b", "leave");
  s.ask(s.town, "c", "leave");
  assert.equal(s.service.partyIdOf("c"), undefined);
  assert.equal(s.service.viewOf("c"), null);
});

test("ติดตาม: เฉพาะสมาชิกในห้องเดียวกัน · ข้ามแมพ = other-map · null = หยุด · เป้าหมายออกจากปาร์ตี้ = หยุดเอง", () => {
  const s = setup();
  s.field.join("a", "A");
  s.field.join("b", "B");
  s.town.join("c", "C");
  pair(s, s.field, "a", "b");
  s.ask(s.field, "a", "invite", { targetId: "c" });
  s.ask(s.town, "c", "answer", { inviteId: s.town.last<PartyInvitesEvent>("c", S2C.partyInvites)!.invites[0]!.inviteId, accept: true });
  assert.equal(s.ask(s.field, "b", "follow", { targetId: "a" }).ok, true);
  assert.equal(s.field.last<PartySnapshot>("b", S2C.party)!.party!.members.find((m) => m.playerId === "b")!.following, "a");
  assert.equal(s.ask(s.field, "b", "follow", { targetId: "c" }).reason, "other-map");
  assert.equal(s.ask(s.field, "b", "follow", { targetId: "b" }).reason, "self");
  assert.equal(s.ask(s.field, "b", "follow", { targetId: null }).ok, true);
  assert.equal(s.field.last<PartySnapshot>("b", S2C.party)!.party!.members.find((m) => m.playerId === "b")!.following, "");
  s.ask(s.field, "b", "follow", { targetId: "a" });
  s.ask(s.field, "a", "leave");
  assert.equal(s.field.last<PartySnapshot>("b", S2C.party)!.party!.members.find((m) => m.playerId === "b")!.following, "");
});

test("กติกาแบ่ง: เฉพาะหัวหน้า · ต้องส่งรุ่นกติกาที่เห็น · เปลี่ยนแล้วรุ่นขึ้น คำเชิญที่เห็นกติกาเก่าตอบรับไม่ได้ (rules-changed)", () => {
  const s = setup();
  for (const id of ["a", "b", "c"]) s.town.join(id, id.toUpperCase());
  pair(s, s.town, "a", "b");
  s.ask(s.town, "a", "invite", { targetId: "c" });
  const inv = s.town.last<PartyInvitesEvent>("c", S2C.partyInvites)!.invites[0]!;
  assert.equal(inv.rules.version, 1);
  assert.equal(s.ask(s.town, "b", "rules", { exp: "killer", loot: "random", rulesVersion: 1 }).reason, "not-leader");
  assert.equal(s.ask(s.town, "a", "rules", { exp: "nope", loot: "random", rulesVersion: 1 }).reason, "bad-request");
  assert.equal(s.ask(s.town, "a", "rules", { exp: "killer", loot: "random", rulesVersion: 9 }).reason, "rules-changed");
  assert.equal(s.ask(s.town, "a", "rules", { exp: "killer", loot: "random", rulesVersion: 1 }).ok, true);
  assert.deepEqual(s.town.last<PartySnapshot>("b", S2C.party)!.party!.rules, { exp: "killer", loot: "random", version: 2 });
  assert.deepEqual(s.town.last<PartyEvent>("b", S2C.partyEvent), { kind: "rules", name: "A" });
  // c เห็นคำเชิญใหม่พร้อมกติกาใหม่ · ตอบด้วยรุ่นเก่า = rules-changed คำเชิญยังอยู่
  assert.equal(s.town.last<PartyInvitesEvent>("c", S2C.partyInvites)!.invites[0]!.rules.version, 2);
  assert.equal(s.ask(s.town, "c", "answer", { inviteId: inv.inviteId, accept: true, rulesVersion: 1 }).reason, "rules-changed");
  assert.equal(s.ask(s.town, "c", "answer", { inviteId: inv.inviteId, accept: true, rulesVersion: 2 }).ok, true);
});

test("ย้ายแมพ: ปาร์ตี้อยู่รอด ที่นั่งใหม่ได้สถานะทันที แผนที่ของสมาชิกเปลี่ยน ไม่ขึ้นออฟไลน์ระหว่างเดินทาง", () => {
  const s = setup();
  s.town.join("a", "A");
  s.town.join("b", "B");
  const pid = pair(s, s.town, "a", "b");
  // b ออกจากเมือง (ยังไม่เข้าทุ่ง)
  s.town.leave("b");
  s.clock.t += PARTY.travelGraceMs - 1;
  s.service.pump();
  const mid = s.town.last<PartySnapshot>("a", S2C.party)!.party!.members.find((m) => m.playerId === "b")!;
  assert.equal(mid.online, true, "ระหว่างเดินทางยังนับออนไลน์");
  // เข้าทุ่ง: ที่นั่งใหม่ (sessionId ใหม่) ได้ก้อนทันที
  s.field.join("b", "B");
  s.service.pump();
  const snap = s.field.last<PartySnapshot>("b", S2C.party)!;
  assert.equal(snap.party?.partyId, pid);
  assert.equal(s.town.last<PartySnapshot>("a", S2C.party)!.party!.members.find((m) => m.playerId === "b")!.mapId, "meadow-01");
  assert.equal(s.service.partyIdOf("b"), pid);
});

test("หลุดแล้วต่อใหม่: ยังเป็นสมาชิก ได้ก้อนล่าสุดอีกครั้ง · หัวหน้าหลุดนานย้ายตำแหน่ง · หลุดเกินเวลาถูกนำออก", () => {
  const s = setup();
  for (const id of ["a", "b", "c"]) s.town.join(id, id.toUpperCase());
  pair(s, s.town, "a", "b");
  pair(s, s.town, "a", "c");
  const before = s.town.all<PartySnapshot>("c", S2C.party).length;
  s.town.seatOf("c").disconnected = true;
  s.service.pump();
  s.town.seatOf("c").disconnected = false;
  s.service.pump();
  assert.equal(s.town.all<PartySnapshot>("c", S2C.party).length, before + 1, "ต่อกลับมาแล้วส่งก้อนล่าสุดซ้ำ");
  assert.equal(s.service.partyIdOf("c"), s.service.partyIdOf("a"));

  // หัวหน้า a หลุด: ยังไม่ครบเวลา ตำแหน่งอยู่เดิม
  s.town.seatOf("a").disconnected = true;
  s.service.pump();
  s.clock.t += PARTY.leaderHandoffMs;
  s.service.pump();
  assert.equal(s.service.viewOf("b")!.leaderId, "a");
  s.clock.t += 1;
  s.service.pump();
  assert.equal(s.service.viewOf("b")!.leaderId, "b", "ย้ายไปสมาชิกออนไลน์คนแรกตามลำดับเข้า");
  assert.equal(s.service.viewOf("b")!.members.find((m) => m.playerId === "a")!.online, false);
  // หลุดเกิน offlineKeepMs: ถูกนำออก
  s.town.leave("a");
  s.clock.t += PARTY.offlineKeepMs;
  s.service.pump();
  assert.equal(s.service.partyIdOf("a"), undefined);
  assert.deepEqual(s.service.viewOf("b")!.members.map((m) => m.playerId), ["b", "c"]);
  assert.deepEqual(s.town.last<PartyEvent>("c", S2C.partyEvent), { kind: "removed-offline", name: "A" });
});

test("ค่าสมาชิกในกรอบปาร์ตี้: HP MP เลเวล ล้ม/เวลาที่ล้ม ส่งเมื่อเปลี่ยนเท่านั้น", () => {
  const s = setup();
  s.field.join("a", "A");
  s.field.join("b", "B");
  pair(s, s.field, "a", "b");
  const count = () => s.field.all<PartySnapshot>("a", S2C.party).length;
  const n0 = count();
  s.service.pump();
  assert.equal(count(), n0, "ไม่มีอะไรเปลี่ยน ไม่ส่งซ้ำ");
  const b = s.field.seatOf("b");
  b.hp = 0;
  b.downAt = s.clock.t - 1_000;
  s.service.pump();
  assert.equal(count(), n0 + 1);
  const row = s.field.last<PartySnapshot>("a", S2C.party)!.party!.members.find((m) => m.playerId === "b")!;
  assert.equal(row.down, true);
  assert.equal(row.downAt, s.clock.t - 1_000);
  assert.deepEqual([row.hp, row.maxHp, row.mp, row.maxMp, row.level], [0, 120, 40, 50, 3]);
});

test("ข้อมูลตอนมอนตาย: สมาชิกที่มีสิทธิ์เฉพาะที่ห้องยืนยัน เรียงตามลำดับเข้า · คิวแบ่งของแยกต่อชนิดและจำข้ามการตาย", () => {
  const s = setup();
  for (const id of ["a", "b", "c"]) s.field.join(id, id.toUpperCase());
  pair(s, s.field, "a", "b");
  pair(s, s.field, "a", "c");
  const of = s.service.killPartyOf((id) => id !== "c");
  const info = of("b")!;
  assert.deepEqual(info.eligible, ["a", "b"]);
  assert.equal(of("a"), info, "ปาร์ตี้เดียวกันได้ข้อมูลก้อนเดียว");
  assert.equal(of("z"), undefined);
  assert.deepEqual([info.turn(info.eligible, "jelly"), info.turn(info.eligible, "jelly"), info.turn(info.eligible, "sword"), info.turn(info.eligible, "jelly")], ["a", "b", "a", "a"]);
  const next = s.service.killPartyOf(() => true)("a")!;
  assert.equal(next.turn(next.eligible, "jelly"), "b", "ต่อคิวเดิมของปาร์ตี้");
});

test("G11.54 บล็อกกัน (ทิศใดก็ได้): ชวนปาร์ตี้ไม่ได้ ไม่มีการ์ด · บล็อกหลังชวน การ์ดหายเอง · เลิกบล็อกแล้วชวนได้", () => {
  for (const pairOf of ["a>b", "b>a"]) {
    const s = setup();
    s.town.join("a", "Mali");
    s.town.join("b", "Rin");
    s.blocked.add(pairOf);
    assert.equal(s.ask(s.town, "a", "invite", { targetId: "b" }).reason, "not-online");
    assert.equal(s.ask(s.town, "a", "invite", { targetName: "Rin" }).reason, "not-online");
    assert.deepEqual(s.service.invitesFor("b"), []);
    s.blocked.clear();
    assert.equal(s.ask(s.town, "a", "invite", { targetId: "b" }).ok, true);
    s.blocked.add(pairOf);
    s.service.pump();
    assert.deepEqual(s.town.last<PartyInvitesEvent>("b", S2C.partyInvites)!.invites, []);
  }
});

test("G11.54 ถูกปฏิเสธหรือไม่ตอบจนหมดเวลา: ชวนคนเดิมซ้ำได้หลัง 30 วินาที · ชวนคนอื่นและคนอื่นชวนได้เลย", () => {
  for (const how of ["declined", "expired"]) {
    const s = setup();
    for (const id of ["a", "b", "c"]) s.town.join(id, id.toUpperCase());
    s.ask(s.town, "a", "invite", { targetId: "b" });
    if (how === "declined") s.ask(s.town, "b", "answer", { inviteId: s.service.invitesFor("b")[0]!.inviteId, accept: false });
    else {
      s.clock.t += PARTY.inviteTtlMs;
      s.service.pump();
    }
    for (let i = 0; i < 20; i++) assert.equal(s.ask(s.town, "a", "invite", { targetId: "b" }).reason, "already-invited");
    assert.deepEqual(s.service.invitesFor("b"), []);
    assert.equal(s.ask(s.town, "a", "invite", { targetId: "c" }).ok, true);
    assert.equal(s.ask(s.town, "c", "invite", { targetId: "b" }).ok, true);
    s.clock.t += PARTY_ASK_AGAIN_MS;
    assert.equal(s.ask(s.town, "a", "invite", { targetId: "b" }).ok, true);
  }
});

test("G11.54 คำเชิญที่ส่งไว้ก่อนเข้าปาร์ตี้คนอื่นไม่กินที่ว่าง · ผู้ชวนที่ตั้งปาร์ตี้เองคำเชิญยังใช้ได้", () => {
  const s = setup();
  for (const id of ["a", "x", "c", "d", "e", "f"]) s.town.join(id, id.toUpperCase());
  for (const id of ["c", "d", "e"]) assert.equal(s.ask(s.town, "x", "invite", { targetId: id }).ok, true);
  pair(s, s.town, "a", "x");
  assert.deepEqual(s.town.last<PartySnapshot>("a", S2C.party)!.party!.pending, []);
  assert.deepEqual(s.service.invitesFor("c"), []);
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "f" }).ok, true);

  const own = setup();
  for (const id of ["a", "b", "c"]) own.town.join(id, id.toUpperCase());
  for (const id of ["b", "c"]) own.ask(own.town, "a", "invite", { targetId: id });
  for (const id of ["b", "c"]) assert.equal(own.ask(own.town, id, "answer", { inviteId: own.service.invitesFor(id)[0]!.inviteId, accept: true }).ok, true);
  assert.equal(own.service.viewOf("a")!.members.length, 3);
});
