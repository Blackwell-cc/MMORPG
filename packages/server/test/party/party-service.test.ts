// บริการปาร์ตี้กลาง (G11.2) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ห้องปลอมสองห้อง (เมือง ทุ่ง) อ่านที่นั่งจากรายการ เก็บทุกข้อความที่ส่ง · นาฬิกาเดินเอง
import { test } from "node:test";
import assert from "node:assert/strict";
import { S2C, type PartyEvent, type PartyInvitesEvent, type PartyListEvent, type PartyResult, type PartySnapshot } from "@upclass/shared";
import { PARTY } from "@upclass/shared/data/party.ts";
import { PARTY_ASK_AGAIN_MS, PartyService } from "../../src/party/party-service.ts";
import { FakeRoom } from "./fake-room.ts";

function setup() {
  const clock = { t: 1_000_000 };
  let n = 0;
  const blocked = new Set<string>();
  const service = new PartyService({ now: () => clock.t, autoPump: false, newId: () => `id${++n}`, blocks: { isBlocked: (o, t) => blocked.has(`${o}>${t}`) }, accountOf: (id) => id.split("/")[0]! });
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

// ---------- (G11.62) ขอเข้าร่วมปาร์ตี้ ----------

const cards = (room: FakeRoom, id: string) => room.last<PartyInvitesEvent>(id, S2C.partyInvites)?.invites ?? [];
const kinds = (room: FakeRoom, id: string) => room.all<PartyEvent>(id, S2C.partyEvent).map((e) => e.kind);

test("G11.62 ขอเข้าร่วม: คลิกสมาชิกคนใดก็ได้ การ์ดถึงหัวหน้าเท่านั้น · หัวหน้ารับแล้วเข้าปาร์ตี้ · คนในห้องรู้ว่าใครมีปาร์ตี้", () => {
  const s = setup();
  for (const id of ["a", "b", "c"]) s.town.join(id, id.toUpperCase());
  const party = pair(s, s.town, "a", "b");
  assert.deepEqual(["a", "b", "c"].map((id) => s.town.marks.get(s.town.sid(id))), [true, true, false]);
  // หัวหน้าคือ a แต่ c คลิกที่ b
  assert.deepEqual({ ...s.ask(s.town, "c", "ask", { targetId: "b" }), requestId: "" }, { requestId: "", action: "ask", ok: true });
  assert.equal(cards(s.town, "b").length, 0, "สมาชิกธรรมดาไม่เห็นการ์ด");
  const [card] = cards(s.town, "a");
  assert.equal(card!.ask, true);
  assert.equal(card!.fromName, "C");
  assert.deepEqual(card!.members, ["A", "B"]);
  assert.equal(s.service.viewOf("a")!.pending.length, 0, "คำขอเข้าร่วมไม่นับเป็นคำเชิญ ไม่จองที่นั่ง");
  // คนอื่นตอบแทนหัวหน้าไม่ได้ รวมถึงคนขอเอง
  for (const id of ["b", "c"]) assert.equal(s.ask(s.town, id, "answer", { inviteId: card!.inviteId, accept: true }).reason, "invite-gone");
  assert.equal(s.ask(s.town, "a", "answer", { inviteId: card!.inviteId, accept: true }).ok, true);
  assert.equal(s.service.partyIdOf("c"), party);
  assert.deepEqual(s.service.viewOf("c")!.members.map((m) => m.playerId), ["a", "b", "c"]);
  assert.equal(cards(s.town, "a").length, 0);
  assert.deepEqual(s.town.last<PartyEvent>("c", S2C.partyEvent), { kind: "joined", name: "A", you: true });
  assert.deepEqual(s.town.last<PartyEvent>("b", S2C.partyEvent), { kind: "joined", name: "C" });
  assert.equal(s.town.marks.get(s.town.sid("c")), true);
});

test("G11.62 ขอเข้าร่วมไม่ได้: ไม่มีปาร์ตี้ อยู่ปาร์ตี้กับคนอื่น เต็ม บล็อก · ขอซ้ำต้องพัก", () => {
  const s = setup();
  for (const id of ["a", "b", "c", "d", "e", "f", "x", "y"]) s.town.join(id, id.toUpperCase());
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "a" }).reason, "target-no-party");
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "c" }).reason, "self");
  assert.equal(s.ask(s.town, "c", "ask", { targetName: "nobody" }).reason, "not-online");
  pair(s, s.town, "a", "b");
  pair(s, s.town, "x", "y");
  assert.equal(s.ask(s.town, "x", "ask", { targetId: "a" }).reason, "in-party");
  assert.equal(s.ask(s.town, "b", "ask", { targetId: "a" }).reason, "in-party");
  s.blocked.add("a>c");
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "b" }).reason, "not-online", "หัวหน้าบล็อกไว้");
  s.blocked.clear();
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "a" }).ok, true);
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "b" }).reason, "already-asked");
  // ขอปาร์ตี้อื่น = คำขอเก่ายกเลิก · สลับกลับไปทันทีไม่ได้
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "x" }).ok, true);
  assert.equal(cards(s.town, "a").length, 0);
  assert.equal(cards(s.town, "x").length, 1);
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "a" }).reason, "already-asked");
  // หัวหน้าปฏิเสธ
  s.ask(s.town, "x", "answer", { inviteId: cards(s.town, "x")[0]!.inviteId, accept: false });
  assert.deepEqual(s.town.last<PartyEvent>("c", S2C.partyEvent), { kind: "ask-declined", name: "X" });
  assert.equal(s.service.partyIdOf("c"), undefined);
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "x" }).reason, "already-asked");
  s.clock.t += PARTY_ASK_AGAIN_MS;
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "x" }).ok, true);
  // ไม่ตอบจนหมดเวลา
  s.clock.t += PARTY.inviteTtlMs;
  s.service.pump();
  assert.equal(kinds(s.town, "c").at(-1), "ask-expired");
  assert.equal(cards(s.town, "x").length, 0);
  // เต็ม
  for (const id of ["d", "e", "f"]) pair(s, s.town, "a", id);
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "f" }).reason, "full");
});

test("G11.62 หัวหน้าชวนคนที่ขอค้างอยู่ หรือขอปาร์ตี้ที่ชวนเราค้างอยู่ = เข้าทันที · ปาร์ตี้ของตัวเองคนเดียวไม่ขวาง", () => {
  const s = setup();
  for (const id of ["a", "b", "c", "d"]) s.town.join(id, id.toUpperCase());
  const party = pair(s, s.town, "a", "b");
  s.ask(s.town, "c", "ask", { targetId: "a" });
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "c" }).ok, true);
  assert.equal(s.service.partyIdOf("c"), party);
  assert.equal(s.ask(s.town, "d", "create").ok, true);
  const solo = s.service.partyIdOf("d");
  assert.equal(s.ask(s.town, "d", "ask", { targetId: "a" }).ok, true);
  assert.equal(s.service.partyIdOf("d"), solo, "ยังไม่รับ = ยังอยู่ที่เดิม");
  s.ask(s.town, "a", "answer", { inviteId: cards(s.town, "a")[0]!.inviteId, accept: true });
  assert.equal(s.service.partyIdOf("d"), party);
  assert.equal(s.service.viewOf("a")!.members.length, 4);
  // ขอหลังถูกชวน
  s.town.join("e", "E");
  s.ask(s.town, "a", "invite", { targetId: "e" });
  assert.equal(s.ask(s.town, "e", "ask", { targetId: "b" }).ok, true);
  assert.equal(s.service.partyIdOf("e"), party);
});

test("G11.62 หัวหน้าเปลี่ยนคน การ์ดย้ายตาม · ปาร์ตี้เต็มแล้วคนขอได้รู้ · คนขอหลุดชั่วคราวกดรับใหม่ได้", () => {
  const s = setup();
  for (const id of ["a", "b", "c", "d", "e", "f"]) s.town.join(id, id.toUpperCase());
  pair(s, s.town, "a", "b");
  s.ask(s.town, "f", "ask", { targetId: "a" });
  s.ask(s.town, "a", "lead", { targetId: "b" });
  assert.equal(cards(s.town, "a").length, 0);
  const card = cards(s.town, "b")[0]!;
  assert.equal(s.ask(s.town, "a", "answer", { inviteId: card.inviteId, accept: true }).reason, "invite-gone");
  s.town.seatOf("f").disconnected = true;
  assert.equal(s.ask(s.town, "b", "answer", { inviteId: card.inviteId, accept: true }).reason, "not-online");
  s.town.seatOf("f").disconnected = false;
  for (const id of ["c", "d", "e"]) pair(s, s.town, "b", id);
  assert.deepEqual(s.town.last<PartyEvent>("f", S2C.partyEvent), { kind: "ask-full", name: "A" });
  assert.equal(cards(s.town, "b").length, 0);
});

// ---------- (G11.63) สลับตัวละครในบัญชีเดียวกัน ----------

test("G11.63 สลับตัวละคร: ตัวใหม่อยู่ปาร์ตี้เดิม ลำดับและหัวหน้าต่อจากตัวเดิม · คนอื่นได้ข่าว", () => {
  const s = setup();
  s.town.join("u/main", "Knight");
  s.town.join("b", "Bow");
  const party = pair(s, s.town, "u/main", "b");
  assert.equal(s.ask(s.town, "b", "follow", { targetId: "u/main" }).ok, true);
  s.clock.t += 250;
  s.service.pump();
  // ออกไปเลือกตัวละคร 20 วินาที แล้วเข้าอีกแมพด้วยตัวใหม่
  s.town.leave("u/main");
  s.clock.t += 20_000;
  s.service.pump();
  assert.equal(s.service.viewOf("b")!.members.length, 2, "ระหว่างเลือกตัวยังอยู่ในปาร์ตี้");
  s.field.join("u/extra", "Rogue");
  s.clock.t += 250;
  s.service.pump();
  const view = s.service.viewOf("b")!;
  assert.equal(view.partyId, party);
  assert.deepEqual(view.members.map((m) => [m.playerId, m.name, m.leader, m.online]), [["u/extra", "Rogue", true, true], ["b", "Bow", false, true]]);
  assert.equal(view.members[1]!.following, "u/extra");
  assert.equal(s.service.partyIdOf("u/main"), undefined);
  assert.equal(s.field.last<PartySnapshot>("u/extra", S2C.party)!.party!.partyId, party);
  assert.equal(s.field.marks.get(s.field.sid("u/extra")), true);
  assert.deepEqual(s.town.last<PartyEvent>("b", S2C.partyEvent), { kind: "switched", name: "Rogue", from: "Knight" });
  assert.deepEqual(s.field.last<PartyEvent>("u/extra", S2C.partyEvent), { kind: "switched", name: "Rogue", from: "Knight", you: true });
  assert.equal(s.ask(s.field, "u/extra", "kick", { targetId: "b" }).ok, true, "ยังใช้สิทธิ์หัวหน้าได้");
});

test("G11.63 ปิดหน้าแล้วที่นั่งเดิมค้างรอต่อใหม่: ตัวใหม่รับช่วงทันที · ตัวเดิมกลับมาเห็นว่าไม่อยู่ในปาร์ตี้แล้ว", () => {
  const s = setup();
  s.town.join("u/main", "Knight");
  s.town.join("b", "Bow");
  const party = pair(s, s.town, "b", "u/main");
  s.clock.t += 250;
  s.town.seatOf("u/main").disconnected = true;
  s.town.join("u/extra", "Rogue");
  s.service.pump();
  assert.equal(s.service.partyIdOf("u/extra"), party);
  assert.equal(s.service.viewOf("b")!.leaderId, "b");
  s.town.seatOf("u/main").disconnected = false;
  s.clock.t += 250;
  s.service.pump();
  assert.deepEqual(s.town.last<PartySnapshot>("u/main", S2C.party), { party: null });
  assert.equal(s.service.partyIdOf("u/extra"), party, "ไม่แย่งกลับ");
});

test("G11.63 เปิดสองตัวพร้อมกัน: ตัวแรกย้ายแมพ ตัวที่สองไม่แย่งที่ · คนละบัญชีไม่เกี่ยวกัน", () => {
  const s = setup();
  for (const [id, name] of [["u/main", "Knight"], ["u/extra", "Rogue"], ["b", "Bow"], ["v/main", "Other"]] as const) s.town.join(id, name);
  s.service.pump();
  const party = pair(s, s.town, "u/main", "b");
  s.clock.t += 250;
  s.service.pump();
  s.town.leave("u/main");
  for (let i = 0; i < 20; i++) {
    s.clock.t += 250;
    s.service.pump();
  }
  assert.equal(s.service.partyIdOf("u/extra"), undefined);
  s.field.join("u/main", "Knight");
  s.service.pump();
  assert.equal(s.service.partyIdOf("u/main"), party);
  // ตัวแรกออกไปจริงนานกว่า 60 วินาที ตัวที่ยังเล่นอยู่ของบัญชีเดียวกันรับต่อ
  s.field.leave("u/main");
  for (let ms = 0; ms <= PARTY.twinSeatMs; ms += 5_000) {
    s.clock.t += 5_000;
    s.service.pump();
  }
  assert.equal(s.service.partyIdOf("u/extra"), party);
  assert.equal(s.service.partyIdOf("v/main"), undefined);
});

// ---------- (G11.115) ปาร์ตี้เป็นของบัญชี ----------

const HOUR = 60 * 60_000;

/** เวลาผ่านไปทีละรอบเหมือนเซิร์ฟเวอร์จริง (ก้าวไม่เกินเวลาย้ายแมพ) */
function pass(s: ReturnType<typeof setup>, ms: number) {
  for (let left = ms; left > 0; left -= 5_000) {
    s.clock.t += Math.min(left, 5_000);
    s.service.pump();
  }
}

const members = (s: ReturnType<typeof setup>, id: string) => s.service.viewOf(id)?.members.map((m) => m.playerId);

for (const [label, away] of [["20 นาที", 20 * 60_000], ["ข้ามคืน 12 ชั่วโมง", 12 * HOUR]] as const) {
  test(`G11.115 ออกไป ${label} แล้วกลับมาด้วยอีกตัว: นั่งที่เดิมทันที · คู่เล่นก็สลับตัวได้`, () => {
    const s = setup();
    s.town.join("u/main", "Knight");
    s.town.join("v/main", "Bow");
    const party = pair(s, s.town, "u/main", "v/main");
    s.town.leave("u/main");
    s.town.leave("v/main");
    s.clock.t += away;
    s.service.pump();
    s.town.join("u/extra", "Rogue");
    s.service.pump();
    assert.deepEqual([s.service.partyIdOf("u/extra"), members(s, "u/extra")], [party, ["u/extra", "v/main"]]);
    assert.equal(s.service.viewOf("u/extra")!.leaderId, "u/extra");
    s.field.join("v/extra", "Mage");
    s.service.pump();
    assert.deepEqual(s.town.last<PartySnapshot>("u/extra", S2C.party)!.party!.members.map((m) => [m.name, m.online]), [["Rogue", true], ["Mage", true]]);
    // 24 ชั่วโมงเต็มไม่กลับ = ออกจากปาร์ตี้
    s.field.leave("v/extra");
    s.clock.t += PARTY.offlineKeepMs;
    s.service.pump();
    assert.deepEqual(members(s, "u/extra"), ["u/extra", "v/extra"]);
    s.clock.t += 1;
    s.service.pump();
    assert.deepEqual(members(s, "u/extra"), ["u/extra"]);
  });
}

test("G11.115 ตัวใหม่ค้างอยู่ในปาร์ตี้คนเดียว 12 ชั่วโมง: ปิดปาร์ตี้นั้นแล้วกลับไปนั่งกับเพื่อน", () => {
  const s = setup();
  for (const [id, name] of [["u/main", "Knight"], ["b", "Bow"], ["c", "Cleric"]] as const) s.town.join(id, name);
  const party = pair(s, s.town, "u/main", "b");
  s.town.leave("u/main");
  // ปาร์ตี้คนเดียวของตัวที่สอง ตั้งไว้ก่อนเพื่อนกลับมา (ตัวอย่างจริงบนเซฟที่เล่นอยู่)
  const alone = new PartyService({ now: () => s.clock.t, autoPump: false, newId: () => "solo", accountOf: (id) => id.split("/")[0]! });
  alone.addRoom(s.town);
  s.town.join("u/extra", "Rogue");
  const solo = { id: "solo", leaderId: "u/extra", rules: { exp: "equal", loot: "personal", version: 1 } as const, listing: "closed" as const, createdAt: 1, members: [{ playerId: "u/extra", joinedAt: 1, name: "Rogue", level: 3, jobLevel: 1, mapId: "town-01" }] };
  const real = { id: party, leaderId: "b", rules: solo.rules, listing: solo.listing, createdAt: 1, members: ["u/main", "b"].map((playerId, i) => ({ ...solo.members[0]!, playerId, joinedAt: i, awaySince: s.clock.t - 12 * HOUR })) };
  alone.useStore({ load: () => [solo, real], save: () => {} });
  alone.pump();
  assert.equal(alone.partyIdOf("u/extra"), "solo", "just opened: the other character may still come back");
  alone.handle("ask", s.town, s.town.sid("c"), { requestId: "wait", targetId: "u/extra" });
  for (let ms = 0; ms < PARTY.restoredSwitchMs; ms += 250) {
    s.clock.t += 250;
    alone.pump();
  }
  assert.equal(alone.partyIdOf("u/extra"), party);
  assert.deepEqual(alone.viewOf("b")!.members.map((m) => m.playerId), ["u/extra", "b"]);
  assert.equal(s.town.last<PartySnapshot>("u/extra", S2C.party)!.party!.partyId, party);
  assert.deepEqual(alone.invitesFor("u/extra"), [], "the request to the closed party is gone");
});

test("G11.115 อยู่ปาร์ตี้ที่มีเพื่อนอยู่แล้ว ไม่ถูกย้าย · ปาร์ตี้คนเดียวของตัวเดิมไม่ดึงปาร์ตี้คนเดียวของตัวใหม่", () => {
  const s = setup();
  for (const [id, name] of [["u/main", "Knight"], ["u/extra", "Rogue"], ["b", "Bow"], ["c", "Cleric"]] as const) s.town.join(id, name);
  const first = pair(s, s.town, "u/main", "b");
  const second = pair(s, s.town, "u/extra", "c");
  s.town.leave("u/main");
  pass(s, 5 * 60_000);
  assert.deepEqual([s.service.partyIdOf("u/extra"), s.service.partyIdOf("u/main")], [second, first]);
  assert.equal(s.ask(s.town, "b", "leave").ok, true);
  assert.equal(s.ask(s.town, "c", "leave").ok, true);
  pass(s, 4 * 60_000);
  assert.deepEqual([s.service.partyIdOf("u/extra"), s.service.partyIdOf("u/main")], [second, first]);
});

test("G11.115 หัวหน้าเลือกตัวละครใหม่ไม่เกิน 3 นาที: ยังเป็นหัวหน้า · เกินแล้วเพื่อนที่อยู่รับแทน", () => {
  for (const [away, leader] of [[170_000, "u/extra"], [PARTY.leaderHandoffMs + 5_000, "b"]] as const) {
    const s = setup();
    s.town.join("u/main", "Knight");
    s.town.join("b", "Bow");
    pair(s, s.town, "u/main", "b");
    s.town.leave("u/main");
    pass(s, away);
    s.town.join("u/extra", "Rogue");
    s.service.pump();
    assert.deepEqual([members(s, "b"), s.service.viewOf("b")!.leaderId], [["u/extra", "b"], leader]);
  }
});

/** ปาร์ตี้ 5 คน: a หัวหน้า · d ออกก่อน แล้ว c · เหลือ a b e ในเกม */
function fullParty() {
  const s = setup();
  for (const id of ["a", "b", "c", "d", "e", "f", "g", "h"]) s.town.join(id, id.toUpperCase());
  for (const id of ["b", "c", "d", "e"]) pair(s, s.town, "a", id);
  s.town.leave("d");
  pass(s, 60_000);
  s.town.leave("c");
  return s;
}

test("G11.115 ปาร์ตี้เต็มแต่มีคนออฟไลน์เกิน 10 นาที: คนใหม่นั่งแทนคนที่ออฟไลน์นานสุด · คนที่อยู่ไม่เสียที่", () => {
  const s = fullParty();
  pass(s, PARTY.offlineYieldMs - 60_000);
  assert.equal(s.ask(s.town, "f", "ask", { targetId: "b" }).reason, "full", "d has been away exactly 10 minutes");
  assert.deepEqual(s.service.sizeOf("a"), { size: 5, max: 5 });
  pass(s, 250);
  assert.deepEqual(s.service.sizeOf("a"), { size: 4, max: 5 });
  assert.deepEqual(s.town.last<PartySnapshot>("a", S2C.party)!.party!.members.map((m) => [m.playerId, m.online, m.longOffline]), [
    ["a", true, undefined],
    ["b", true, undefined],
    ["c", false, undefined],
    ["d", false, true],
    ["e", true, undefined],
  ]);
  // ขอเข้าร่วม แล้วหัวหน้ารับ
  assert.equal(s.ask(s.town, "f", "ask", { targetId: "b" }).ok, true);
  assert.equal(s.ask(s.town, "a", "answer", { inviteId: s.service.invitesFor("a")[0]!.inviteId, accept: true }).ok, true);
  assert.deepEqual(members(s, "a"), ["a", "b", "c", "e", "f"]);
  assert.equal(s.service.partyIdOf("d"), undefined);
  assert.deepEqual(s.town.all<PartyEvent>("b", S2C.partyEvent).slice(-2), [{ kind: "removed-offline", name: "D" }, { kind: "joined", name: "F" }]);
  // c ยังไม่ถึง 10 นาทีตอนนี้ แล้วครบ: หัวหน้าชวน g ได้ แต่ชวน h เพิ่มไม่ได้
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "g" }).reason, "full");
  pass(s, 60_000);
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "g" }).ok, true);
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "h" }).reason, "full");
  assert.deepEqual(members(s, "a"), ["a", "b", "c", "e", "f"], "the seat is given only when g says yes");
  // c กลับมาก่อน g ตอบ: ไม่มีที่แล้ว
  s.town.join("c", "C");
  s.service.pump();
  const invite = s.service.invitesFor("g")[0]!;
  assert.equal(s.ask(s.town, "g", "answer", { inviteId: invite.inviteId, accept: true }).reason, "full");
  assert.deepEqual(members(s, "a"), ["a", "b", "c", "e", "f"]);
});

test("G11.115 คนที่เสียที่นั่งกลับมาทีหลัง: ไม่มีปาร์ตี้ และขอเข้าใหม่ได้ตามปกติ", () => {
  const s = fullParty();
  pass(s, PARTY.offlineYieldMs + 250);
  assert.equal(s.ask(s.town, "a", "invite", { targetId: "f" }).ok, true);
  assert.equal(s.ask(s.town, "f", "answer", { inviteId: s.service.invitesFor("f")[0]!.inviteId, accept: true }).ok, true);
  s.town.join("d", "D");
  s.service.pump();
  assert.deepEqual(s.town.last<PartySnapshot>("d", S2C.party), { party: null });
  assert.equal(s.ask(s.town, "d", "ask", { targetId: "a" }).ok, true, "c has been away for more than 10 minutes too");
});

test("G11.115 ส่วนแบ่งนับเฉพาะคนที่ห้องยืนยันว่าอยู่จริง: สมาชิกออฟไลน์ไม่กิน EXP และของดรอป", () => {
  const s = fullParty();
  pass(s, 30_000);
  const here = new Set([...s.town.seats()].filter((seat) => !seat.disconnected).map((seat) => seat.playerId));
  const killers = s.service.killPartyOf((id) => here.has(id))("a")!;
  assert.deepEqual([...killers.eligible].sort(), ["a", "b", "e"]);
});

test("G11.118 บัฟนับเฉพาะสมาชิกที่ออนไลน์ ไม่ว่าอยู่แมพไหน · ออฟไลน์เกินเวลาย้ายแมพแล้วบัฟหาย กลับมาได้คืน", () => {
  const s = setup();
  for (const id of ["a", "b", "c"]) s.town.join(id, id.toUpperCase());
  for (const id of ["d", "e"]) s.field.join(id, id.toUpperCase());
  assert.deepEqual(s.service.bonusOf("a"), { carryPct: 0, dropPct: 0 }, "ไม่มีปาร์ตี้");
  const pairUp = (room: FakeRoom, id: string) => {
    assert.equal(s.ask(s.town, "a", "invite", { targetId: id }).ok, true);
    assert.equal(s.ask(room, id, "answer", { inviteId: s.service.invitesFor(id)[0]!.inviteId, accept: true }).ok, true);
  };
  pairUp(s.town, "b");
  pairUp(s.town, "c");
  assert.deepEqual(s.service.bonusOf("a"), { carryPct: 0, dropPct: 0 });
  pairUp(s.field, "d");
  assert.deepEqual(s.service.bonusOf("d"), { carryPct: 5, dropPct: 0 });
  pairUp(s.field, "e");
  assert.deepEqual(s.service.bonusOf("a"), { carryPct: 5, dropPct: 5 });
  s.field.seatOf("e").disconnected = true;
  s.clock.t += PARTY.travelGraceMs + 1;
  s.service.pump();
  assert.deepEqual(s.service.bonusOf("a"), { carryPct: 5, dropPct: 0 });
  s.field.seatOf("e").disconnected = false;
  s.service.pump();
  assert.deepEqual(s.service.bonusOf("a"), { carryPct: 5, dropPct: 5 });
});

// ---------- (G11.116) ค้นหาปาร์ตี้ ----------

function browse(s: ReturnType<typeof setup>, room: FakeRoom, id: string) {
  s.clock.t += PARTY.browseGapMs;
  const before = room.all(id, S2C.partyList).length;
  s.service.browse(room, room.sid(id));
  assert.equal(room.all(id, S2C.partyList).length, before + 1);
  return room.last<PartyListEvent>(id, S2C.partyList)!.parties;
}

test("G11.116 เริ่มต้นไม่มีใครเห็น · หัวหน้าเปิดเองแล้วขึ้นในรายชื่อ · ลูกปาร์ตี้เปิดไม่ได้ · ไม่ส่งให้คนที่ไม่ได้ขอ", () => {
  const s = setup();
  for (const [id, name] of [["a", "Mali"], ["b", "Rin"], ["c", "Tian"]] as const) s.town.join(id, name);
  Object.assign(s.town.seatOf("a"), { level: 24, avatar: "novice:x" });
  s.town.seatOf("b").level = 31;
  const partyId = pair(s, s.town, "a", "b");
  assert.equal(s.town.last<PartySnapshot>("b", S2C.party)!.party!.listing, "closed");
  assert.deepEqual(browse(s, s.town, "c"), []);
  assert.equal(s.ask(s.town, "c", "ask", { partyId }).reason, "not-listed");
  assert.equal(s.ask(s.town, "b", "listing", { listing: "ask" }).reason, "not-leader");
  assert.equal(s.ask(s.town, "c", "listing", { listing: "ask" }).reason, "not-in-party");
  for (const listing of [undefined, true, "all", "toString"]) assert.equal(s.ask(s.town, "a", "listing", { listing }).reason, "bad-request");
  assert.equal(s.ask(s.town, "a", "listing", { listing: "ask" }).ok, true);
  assert.equal(s.town.last<PartySnapshot>("b", S2C.party)!.party!.listing, "ask", "every member sees that it is open");
  assert.equal(s.town.all("c", S2C.partyList).length, 1, "nothing is sent until they look again");
  assert.deepEqual(browse(s, s.town, "c"), [
    { partyId, leaderName: "Mali", leaderLevel: 24, leaderAvatar: "novice:x", mapId: "town-01", size: 2, max: 5, minLevel: 24, maxLevel: 31, exp: "equal", loot: "personal", listing: "ask" },
  ]);
  assert.deepEqual(browse(s, s.town, "b"), [], "not one's own party");
  assert.equal(s.ask(s.town, "a", "listing", { listing: "closed" }).ok, true);
  assert.deepEqual(browse(s, s.town, "c"), []);
  // ถามถี่เกินไป = ไม่ตอบ
  s.service.pump();
  browse(s, s.town, "c");
  const n = s.town.all("c", S2C.partyList).length;
  s.service.browse(s.town, s.town.sid("c"));
  s.service.browse(s.town, "nobody");
  assert.equal(s.town.all("c", S2C.partyList).length, n);
});

test("G11.116 ต้องกดรับก่อน: ใช้การ์ดเดียวกับขอเข้าร่วม แถวบอกว่ารออยู่ · ไม่รับแล้วพัก 30 วินาที", () => {
  const s = setup();
  for (const [id, name] of [["a", "Mali"], ["b", "Rin"], ["c", "Tian"]] as const) s.town.join(id, name);
  const partyId = pair(s, s.town, "a", "b");
  s.ask(s.town, "a", "listing", { listing: "ask" });
  const res = s.ask(s.town, "c", "ask", { partyId });
  assert.deepEqual([res.ok, res.joined, s.service.partyIdOf("c")], [true, undefined, undefined]);
  assert.equal(browse(s, s.town, "c")[0]!.asked, true);
  assert.equal(s.service.invitesFor("b").length, 0);
  const card = s.service.invitesFor("a")[0]!;
  assert.deepEqual([card.ask, card.fromName], [true, "Tian"]);
  assert.equal(s.ask(s.town, "a", "answer", { inviteId: card.inviteId, accept: false }).ok, true);
  assert.equal(browse(s, s.town, "c")[0]!.asked, undefined);
  assert.equal(s.ask(s.town, "c", "ask", { partyId }).reason, "already-asked");
  s.clock.t += PARTY_ASK_AGAIN_MS;
  s.service.pump();
  assert.equal(s.ask(s.town, "c", "ask", { partyId }).ok, true);
  assert.equal(s.ask(s.town, "a", "answer", { inviteId: s.service.invitesFor("a")[0]!.inviteId, accept: true }).ok, true);
  assert.equal(s.service.partyIdOf("c"), partyId);
  // หัวหน้าเปลี่ยนเป็นเข้าได้เลย: ออกเองแล้วกลับเข้าได้ทันที ไม่ต้องรอครบ 30 วินาทีจากคำขอแรก
  s.ask(s.town, "a", "listing", { listing: "open" });
  s.ask(s.town, "c", "leave");
  assert.equal(s.ask(s.town, "c", "ask", { partyId }).joined, true);
});

test("G11.116 เข้าได้เลย: ไม่ต้องรอหัวหน้า ทั้งจากรายชื่อและจากการคลิกคน · ถูกเชิญออกแล้วกลับเข้าทันทีไม่ได้ · เต็มแล้วหายจากรายชื่อ", () => {
  const s = setup();
  for (const id of ["a", "b", "c", "d", "e", "f"]) s.town.join(id, id.toUpperCase());
  s.ask(s.town, "a", "create");
  const partyId = s.service.partyIdOf("a")!;
  // ขอไว้ตอนยังต้องกดรับ แล้วหัวหน้าเปลี่ยนเป็นเข้าได้เลย: กดอีกครั้งได้เลย
  s.ask(s.town, "a", "listing", { listing: "ask" });
  assert.equal(s.ask(s.town, "b", "ask", { partyId }).ok, true);
  s.ask(s.town, "a", "listing", { listing: "open" });
  assert.deepEqual(s.ask(s.town, "b", "ask", { partyId }).joined, true);
  assert.deepEqual(s.service.invitesFor("a"), [], "no card left for the leader");
  // ปาร์ตี้คนเดียวของตัวเองไม่ขวาง
  s.ask(s.town, "c", "create");
  assert.equal(s.ask(s.town, "c", "ask", { targetId: "b" }).joined, true);
  assert.deepEqual(s.town.last<PartyEvent>("c", S2C.partyEvent), { kind: "joined", name: "A", you: true });
  assert.deepEqual(members(s, "a"), ["a", "b", "c"]);
  assert.equal(s.ask(s.town, "c", "ask", { partyId }).reason, "in-party");
  assert.equal(s.ask(s.town, "a", "kick", { targetId: "c" }).ok, true);
  assert.equal(s.ask(s.town, "c", "ask", { partyId }).reason, "already-asked");
  s.clock.t += PARTY_ASK_AGAIN_MS;
  s.service.pump();
  assert.equal(s.ask(s.town, "c", "ask", { partyId }).joined, true);
  // ออกเองกลับเข้าได้เลย
  assert.equal(s.ask(s.town, "c", "leave").ok, true);
  for (const id of ["c", "d", "e"]) assert.equal(s.ask(s.town, id, "ask", { partyId }).joined, true);
  assert.deepEqual(browse(s, s.town, "f"), []);
  assert.equal(s.ask(s.town, "f", "ask", { partyId }).reason, "full");
});

test("G11.116 ไม่เห็นกัน: บล็อก หัวหน้าไม่อยู่ในเกม · หัวหน้าสลับตัวยังเปิดอยู่ · หัวหน้าใหม่ต้องเปิดเอง", () => {
  const s = setup();
  for (const [id, name] of [["u/main", "Knight"], ["b", "Bow"], ["c", "Tian"]] as const) s.town.join(id, name);
  const partyId = pair(s, s.town, "u/main", "b");
  s.ask(s.town, "u/main", "listing", { listing: "open" });
  for (const pairOf of ["c>u/main", "u/main>c"]) {
    s.blocked.add(pairOf);
    assert.deepEqual(browse(s, s.town, "c"), []);
    assert.equal(s.ask(s.town, "c", "ask", { partyId }).reason, "not-listed");
    s.blocked.clear();
  }
  assert.equal(browse(s, s.town, "c").length, 1);
  s.town.leave("u/main");
  pass(s, 20_000);
  assert.deepEqual(browse(s, s.town, "c"), []);
  assert.equal(s.ask(s.town, "c", "ask", { partyId }).reason, "not-listed");
  s.town.join("u/extra", "Rogue");
  s.service.pump();
  assert.deepEqual(browse(s, s.town, "c").map((r) => [r.leaderName, r.listing]), [["Rogue", "open"]]);
  assert.equal(s.ask(s.town, "u/extra", "lead", { targetId: "b" }).ok, true);
  assert.equal(s.service.viewOf("b")!.listing, "closed");
  assert.deepEqual(browse(s, s.town, "c"), []);
});

test("G11.116 ลำดับรายชื่อ: แมพเดียวกันก่อน แล้วหัวหน้าเลเวลใกล้กัน · ที่ของคนออฟไลน์นานนับว่าว่างและไม่นับช่วงเลเวล", () => {
  const s = setup();
  const lead = (room: FakeRoom, id: string, level: number) => {
    room.join(id, id.toUpperCase());
    room.seatOf(id).level = level;
    s.ask(room, id, "create");
    s.ask(room, id, "listing", { listing: "open" });
  };
  lead(s.field, "far", 20);
  lead(s.town, "high", 45);
  lead(s.town, "near", 22);
  s.town.join("me", "Me");
  s.town.seatOf("me").level = 20;
  assert.deepEqual(browse(s, s.town, "me").map((r) => r.leaderName), ["NEAR", "HIGH", "FAR"]);
  for (let i = 0; i < 4; i++) {
    s.town.join(`m${i}`, `M${i}`);
    s.town.seatOf(`m${i}`).level = 5 + i;
    s.ask(s.town, `m${i}`, "ask", { targetId: "near" });
  }
  assert.deepEqual(browse(s, s.town, "me").map((r) => r.leaderName), ["HIGH", "FAR"]);
  s.town.leave("m0");
  pass(s, PARTY.offlineYieldMs + 5_000);
  const near = browse(s, s.town, "me")[0]!;
  assert.deepEqual([near.leaderName, near.size, near.minLevel, near.maxLevel], ["NEAR", 4, 6, 22]);
  assert.equal(s.ask(s.town, "me", "ask", { partyId: near.partyId }).joined, true);
  assert.equal(members(s, "me")!.includes("m0"), false);
});
