// บริการเพื่อนและโปรไฟล์ (G11.16 G11.17 G11.19 G11.21 · แชมป์ ทีม E 16 ธ.ค. 2026)
// ห้องจำลอง (PartyRoomLink) + ที่บันทึกในหน่วยความจำ · ทดสอบสิทธิ์เห็นพื้นที่ บล็อก ย้ายแมพ ออฟไลน์ เชื่อมใหม่ กันส่งซ้ำ และโปรไฟล์
import { avatarText } from "@upclass/shared/avatar.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { S2C, type EquippedItem, type FriendEvent, type FriendResult, type FriendsSnapshot, type ProfileResult } from "@upclass/shared";
import { FRIENDS } from "@upclass/shared/data/friends.ts";
import type { PartyRoomLink, SeatView } from "../../src/party/party-service.ts";
import { REQUEST_NOTE_MS, SocialService } from "../../src/social/social-service.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";

interface Sent {
  sessionId: string;
  type: string;
  payload: unknown;
}

class FakeRoom implements PartyRoomLink {
  readonly seatList: SeatView[] = [];
  readonly sent: Sent[] = [];
  constructor(
    readonly roomId: string,
    readonly map: string,
  ) {}
  mapId() {
    return this.map;
  }
  seats() {
    return this.seatList;
  }
  mp() {
    return undefined;
  }
  send(sessionId: string, type: string, payload: unknown) {
    this.sent.push({ sessionId, type, payload });
  }
  sit(playerId: string, name: string, sessionId = `s-${name}`, level = 5): SeatView {
    const seat: SeatView = { sessionId, playerId, name, level, jobLevel: 2, hp: 10, maxHp: 10, disconnected: false, downAt: 0, x: 0, y: 0 };
    this.seatList.push(seat);
    return seat;
  }
  leave(playerId: string) {
    const i = this.seatList.findIndex((s) => s.playerId === playerId);
    if (i >= 0) this.seatList.splice(i, 1);
  }
  last<T>(sessionId: string, type: string): T | undefined {
    return [...this.sent].reverse().find((m) => m.sessionId === sessionId && m.type === type)?.payload as T | undefined;
  }
  count(sessionId: string, type: string): number {
    return this.sent.filter((m) => m.sessionId === sessionId && m.type === type).length;
  }
}

async function world(blocked: Array<[string, string]> = []) {
  const services = createMemoryServices();
  const clock = { now: 1_000_000 };
  const block = new Set(blocked.map(([o, t]) => `${o}>${t}`));
  const social = new SocialService({
    ledger: () => services.friends,
    now: () => clock.now,
    autoPump: false,
    blocks: { isBlocked: (o, t) => block.has(`${o}>${t}`) },
    partyOf: (id) => (id === ids.Rin ? { size: 3, max: 5 } : null),
    equippedOf: async () => undefined,
  });
  const ids: Record<string, string> = {};
  for (const name of ["Aster", "Rin", "Mali", "Ivy"]) ids[name] = (await services.save.loadOrCreatePlayer(`k-${name}`, name)).playerId;
  const meadow = new FakeRoom("room-meadow", "meadow-01");
  const town = new FakeRoom("room-town", "town-01");
  social.addRoom(meadow);
  social.addRoom(town);
  const settle = async () => {
    await social.pump();
    await social.pump();
  };
  const befriend = async (a: string, b: string) => {
    await services.friends!.commitFriend({ playerId: ids[a]!, targetId: ids[b]!, action: "request", blocked: false, now: 1 });
    await services.friends!.commitFriend({ playerId: ids[b]!, targetId: ids[a]!, action: "accept", blocked: false, now: 2 });
  };
  return { services, social, clock, ids, meadow, town, settle, befriend, block };
}

test("เพื่อนออนไลน์เห็นแมพที่อยู่ · ออฟไลน์เห็นเวลาล่าสุด · คนที่ไม่ใช่เพื่อนไม่อยู่ในรายชื่อ", async () => {
  const w = await world();
  await w.befriend("Aster", "Rin");
  await w.befriend("Aster", "Ivy");
  w.meadow.sit(w.ids.Aster!, "Aster");
  w.town.sit(w.ids.Rin!, "Rin");
  w.town.sit(w.ids.Mali!, "Mali");
  await w.settle();

  const snap = w.meadow.last<FriendsSnapshot>("s-Aster", S2C.friends)!;
  assert.ok(snap, "ได้รายชื่อตอนเข้าห้อง");
  assert.equal(snap.maxFriends, FRIENDS.maxFriends);
  const rin = snap.friends.find((f) => f.playerId === w.ids.Rin)!;
  assert.deepEqual(rin, { playerId: w.ids.Rin, name: "Rin", level: 5, online: true, favorite: false, since: 2, mapId: "town-01" });
  const ivy = snap.friends.find((f) => f.playerId === w.ids.Ivy)!;
  assert.equal(ivy.online, false);
  assert.equal(ivy.mapId, undefined, "ออฟไลน์ไม่บอกพื้นที่");
  assert.equal(ivy.server, undefined, "ยังไม่มีระบบเซิร์ฟเวอร์ ไม่ส่ง");
  assert.equal(ivy.channel, undefined);
  assert.equal(snap.friends.some((f) => f.playerId === w.ids.Mali), false);
  const mali = w.town.last<FriendsSnapshot>("s-Mali", S2C.friends)!;
  assert.deepEqual(mali, { friends: [], incoming: [], outgoing: [], maxFriends: FRIENDS.maxFriends }, "คนไม่มีเพื่อนได้รายชื่อว่างเพื่อรู้ว่าระบบพร้อม");
});

test("ย้ายแมพ: ระหว่างเดินทางยังออนไลน์ · ถึงแมพใหม่พื้นที่เปลี่ยน · หลุดเกินเวลาเดินทาง = ออฟไลน์พร้อมเวลาล่าสุด · กลับมาออนไลน์อีก", async () => {
  const w = await world();
  await w.befriend("Aster", "Rin");
  w.meadow.sit(w.ids.Aster!, "Aster");
  w.meadow.sit(w.ids.Rin!, "Rin");
  await w.settle();
  const view = () => w.social.snapshotOf(w.ids.Aster!)!.friends[0]!;
  assert.equal(view().mapId, "meadow-01");

  w.meadow.leave(w.ids.Rin!);
  w.clock.now += 1_000;
  await w.settle();
  assert.equal(view().online, true, "กำลังเดินทาง ยังไม่ขึ้นออฟไลน์");
  assert.equal(view().mapId, "meadow-01");

  w.town.sit(w.ids.Rin!, "Rin", "s-Rin-2");
  w.clock.now += 1_000;
  await w.settle();
  assert.equal(view().mapId, "town-01", "ถึงเมืองแล้ว");

  const leftAt = w.clock.now + 500;
  w.clock.now = leftAt;
  w.town.leave(w.ids.Rin!);
  await w.settle();
  w.clock.now += FRIENDS.travelGraceMs + 1;
  await w.settle();
  assert.deepEqual(view(), { playerId: w.ids.Rin, name: "Rin", level: 5, online: false, favorite: false, since: 2, lastSeenAt: leftAt });

  w.meadow.sit(w.ids.Rin!, "Rin", "s-Rin-3");
  await w.settle();
  assert.equal(view().online, true);
  assert.equal(view().lastSeenAt, undefined);
});

test("หลุดชั่วคราว (ที่นั่ง disconnected) นับเหมือนเดินทาง · เชื่อมใหม่ได้ที่นั่งใหม่ = ส่งรายชื่อซ้ำ · ไม่เปลี่ยนไม่ส่งซ้ำ", async () => {
  const w = await world();
  await w.befriend("Aster", "Rin");
  const aster = w.meadow.sit(w.ids.Aster!, "Aster");
  w.meadow.sit(w.ids.Rin!, "Rin");
  await w.settle();
  await w.settle();
  assert.equal(w.meadow.count("s-Aster", S2C.friends), 1, "ไม่เปลี่ยน ไม่ส่งซ้ำ");

  aster.disconnected = true;
  await w.settle();
  aster.disconnected = false;
  aster.sessionId = "s-Aster-back";
  await w.settle();
  assert.equal(w.meadow.count("s-Aster-back", S2C.friends), 1, "เชื่อมใหม่ได้รายชื่อทันที");
  assert.equal(w.social.snapshotOf(w.ids.Rin!)!.friends[0]!.online, true, "เพื่อนไม่เห็นเราหลุด");
});

test("บล็อก: เพื่อนที่บล็อกกันไม่เห็นพื้นที่ (ทั้งสองทิศ) · ขอเป็นเพื่อนไม่ได้ (unavailable)", async () => {
  const w = await world();
  await w.befriend("Aster", "Rin");
  w.block.add(`${w.ids.Rin}>${w.ids.Aster}`);
  w.meadow.sit(w.ids.Aster!, "Aster");
  w.town.sit(w.ids.Rin!, "Rin");
  w.town.sit(w.ids.Mali!, "Mali");
  await w.settle();
  assert.equal(w.social.snapshotOf(w.ids.Aster!)!.friends[0]!.mapId, undefined, "Rin บล็อก Aster: Aster ไม่เห็นพื้นที่");
  assert.equal(w.social.snapshotOf(w.ids.Rin!)!.friends[0]!.mapId, undefined, "Rin ก็ไม่เห็นพื้นที่ของ Aster");
  assert.equal(w.social.snapshotOf(w.ids.Aster!)!.friends[0]!.online, true, "ยังเห็นว่าออนไลน์ (ไม่บอกว่าถูกบล็อก)");

  w.block.add(`${w.ids.Mali}>${w.ids.Aster}`);
  await w.social.handleFriend(w.meadow, "s-Aster", { requestId: "r1", action: "request", targetId: w.ids.Mali });
  assert.deepEqual(w.meadow.last<FriendResult>("s-Aster", S2C.friendResult), {
    requestId: "r1",
    action: "request",
    ok: false,
    reason: "unavailable",
    targetId: w.ids.Mali,
    name: "Mali",
  });
  assert.equal(w.town.count("s-Mali", S2C.friendEvent), 0, "คนที่บล็อกไม่ได้รับคำขอ");
});

test("ขอด้วยชื่อ → อีกฝ่ายได้แจ้งและเห็นคำขอเข้า · requestId เดิมได้ผลเดิมไม่แจ้งซ้ำ · ตอบรับ → ทั้งคู่เห็นเป็นเพื่อนทันที", async () => {
  const w = await world();
  w.meadow.sit(w.ids.Aster!, "Aster");
  w.town.sit(w.ids.Rin!, "Rin");
  await w.settle();

  await w.social.handleFriend(w.meadow, "s-Aster", { requestId: "q1", action: "request", targetName: "  rin " });
  const sent = { requestId: "q1", action: "request", ok: true, outcome: "sent", targetId: w.ids.Rin, name: "Rin" };
  assert.deepEqual(w.meadow.last<FriendResult>("s-Aster", S2C.friendResult), sent);
  assert.deepEqual(w.town.last<FriendEvent>("s-Rin", S2C.friendEvent), { kind: "request-in", playerId: w.ids.Aster, name: "Aster" });
  const rinSnap = w.town.last<FriendsSnapshot>("s-Rin", S2C.friends)!;
  assert.deepEqual(rinSnap.incoming, [{ playerId: w.ids.Aster, name: "Aster", level: 5, at: 1_000_000 }], "ส่งทันที ไม่รอรอบ");
  assert.deepEqual(w.meadow.last<FriendsSnapshot>("s-Aster", S2C.friends)!.outgoing.map((r) => r.playerId), [w.ids.Rin]);

  await w.social.handleFriend(w.meadow, "s-Aster", { requestId: "q1", action: "cancel", targetId: w.ids.Rin });
  assert.deepEqual(w.meadow.last<FriendResult>("s-Aster", S2C.friendResult), sent, "requestId เดิม = ผลเดิม ไม่ทำคำสั่งใหม่");
  assert.equal(w.town.count("s-Rin", S2C.friendEvent), 1);
  await w.social.handleFriend(w.meadow, "s-Aster", { requestId: "q2", action: "request", targetId: w.ids.Rin });
  assert.equal(w.meadow.last<FriendResult>("s-Aster", S2C.friendResult)!.outcome, "already-sent", "กดซ้ำด้วยรหัสใหม่ไม่สร้างคำขอเพิ่ม");
  assert.equal(w.town.count("s-Rin", S2C.friendEvent), 1, "ไม่แจ้งซ้ำ");

  await w.social.handleFriend(w.town, "s-Rin", { requestId: "a1", action: "accept", targetId: w.ids.Aster });
  assert.equal(w.town.last<FriendResult>("s-Rin", S2C.friendResult)!.outcome, "friends");
  assert.deepEqual(w.meadow.last<FriendEvent>("s-Aster", S2C.friendEvent), { kind: "accepted", playerId: w.ids.Rin, name: "Rin" });
  assert.equal(w.meadow.last<FriendsSnapshot>("s-Aster", S2C.friends)!.friends[0]!.mapId, "town-01");
  assert.equal(w.town.last<FriendsSnapshot>("s-Rin", S2C.friends)!.friends[0]!.mapId, "meadow-01");

  await w.social.handleFriend(w.meadow, "s-Aster", { requestId: "f1", action: "favorite", targetId: w.ids.Rin, on: true });
  assert.equal(w.meadow.last<FriendsSnapshot>("s-Aster", S2C.friends)!.friends[0]!.favorite, true);
  assert.equal(w.town.last<FriendsSnapshot>("s-Rin", S2C.friends)!.friends[0]!.favorite, false, "ดาวแยกรายผู้ใช้");
  await w.social.handleFriend(w.meadow, "s-Aster", { requestId: "f2", action: "favorite", targetId: w.ids.Rin, on: "yes" });
  assert.equal(w.meadow.last<FriendResult>("s-Aster", S2C.friendResult)!.reason, "bad-request");

  await w.social.handleFriend(w.town, "s-Rin", { requestId: "x1", action: "remove", targetId: w.ids.Aster });
  assert.deepEqual(w.meadow.last<FriendsSnapshot>("s-Aster", S2C.friends)!.friends, [], "ลบแล้วหายจากทั้งสองฝั่ง");
  assert.deepEqual(w.town.last<FriendsSnapshot>("s-Rin", S2C.friends)!.friends, []);
});

test("ออฟไลน์แล้วกลับมาส่ง requestId เดิมซ้ำ (หน่วยความจำของบริการล้างแล้ว) = ผลแรกจากตัวบันทึก ไม่เป็น error ไม่แจ้งซ้ำ", async () => {
  const w = await world();
  w.meadow.sit(w.ids.Aster!, "Aster");
  w.meadow.sit(w.ids.Rin!, "Rin");
  await w.settle();
  await w.social.handleFriend(w.meadow, "s-Aster", { requestId: "ask", action: "request", targetId: w.ids.Rin });
  await w.social.handleFriend(w.meadow, "s-Rin", { requestId: "ok", action: "accept", targetId: w.ids.Aster });
  const first = w.meadow.last<FriendResult>("s-Rin", S2C.friendResult)!;
  assert.equal(first.outcome, "friends");
  const events = w.meadow.count("s-Aster", S2C.friendEvent);

  w.meadow.leave(w.ids.Rin!);
  await w.settle();
  w.clock.now += FRIENDS.travelGraceMs + 1;
  await w.settle();
  w.meadow.sit(w.ids.Rin!, "Rin", "s-Rin-2");
  await w.settle();
  await w.social.handleFriend(w.meadow, "s-Rin-2", { requestId: "ok", action: "accept", targetId: w.ids.Aster });
  assert.deepEqual(w.meadow.last<FriendResult>("s-Rin-2", S2C.friendResult), first, "ได้ผลแรก friends ไม่ใช่ already-friends");
  assert.equal(w.meadow.count("s-Aster", S2C.friendEvent), events, "ไม่แจ้ง accepted ซ้ำ");
});

test("ขอคนที่ออฟไลน์ด้วยชื่อ (หาในบันทึก) · เขาเข้าเกมทีหลังเห็นคำขอ · ไม่พบ · ตัวเอง · ข้อความเสีย · ไม่มีที่บันทึก", async () => {
  const w = await world();
  w.meadow.sit(w.ids.Aster!, "Aster");
  await w.settle();
  const result = async (raw: Record<string, unknown>) => {
    await w.social.handleFriend(w.meadow, "s-Aster", raw);
    return w.meadow.last<FriendResult>("s-Aster", S2C.friendResult)!;
  };
  assert.equal((await result({ requestId: "o1", action: "request", targetName: "Ivy" })).outcome, "sent");
  assert.equal((await result({ requestId: "o2", action: "request", targetName: "Nobody" })).reason, "not-found");
  assert.equal((await result({ requestId: "o3", action: "request", targetId: w.ids.Aster })).reason, "self");
  assert.equal((await result({ requestId: "o4", action: "block", targetId: w.ids.Ivy })).reason, "bad-request");
  assert.equal((await result({ requestId: "o5", action: "request" })).reason, "bad-request");
  assert.equal((await result({ requestId: "o6", action: "request", targetName: "x".repeat(FRIENDS.nameMaxLength + 1) })).reason, "bad-request");
  const before = w.meadow.sent.length;
  await w.social.handleFriend(w.meadow, "s-Aster", { action: "request", targetName: "Ivy" });
  await w.social.handleFriend(w.meadow, "s-nobody", { requestId: "z", action: "request", targetName: "Ivy" });
  assert.equal(w.meadow.sent.length, before, "ไม่มี requestId หรือไม่มีที่นั่ง = ไม่ตอบ");
  assert.equal(w.meadow.last<FriendsSnapshot>("s-Aster", S2C.friends)!.outgoing[0]!.name, "Ivy", "ชื่อคนออฟไลน์มาจากบันทึก");

  w.town.sit(w.ids.Ivy!, "Ivy");
  await w.settle();
  assert.equal(w.town.last<FriendsSnapshot>("s-Ivy", S2C.friends)!.incoming[0]!.playerId, w.ids.Aster);

  const bare = new SocialService({ ledger: () => undefined, autoPump: false });
  bare.addRoom(w.meadow);
  await bare.handleFriend(w.meadow, "s-Aster", { requestId: "u1", action: "request", targetName: "Ivy" });
  assert.equal(w.meadow.last<FriendResult>("s-Aster", S2C.friendResult)!.reason, "unavailable-service");
});

test("โปรไฟล์: ข้อมูลสาธารณะ · พื้นที่เฉพาะเพื่อน · คนที่บล็อกเราซ่อนออนไลน์และปาร์ตี้ · ถามถี่เกิน = too-fast", async () => {
  const w = await world();
  await w.befriend("Aster", "Mali");
  w.meadow.sit(w.ids.Aster!, "Aster");
  w.town.sit(w.ids.Rin!, "Rin", "s-Rin", 13);
  w.town.sit(w.ids.Mali!, "Mali");
  await w.settle();
  const profile = async (raw: Record<string, unknown>) => {
    await w.social.handleProfile(w.meadow, "s-Aster", raw);
    return w.meadow.last<ProfileResult>("s-Aster", S2C.profileResult)!;
  };

  assert.deepEqual(await profile({ requestId: "p1", targetName: "Rin" }), {
    requestId: "p1",
    ok: true,
    profile: { playerId: w.ids.Rin, name: "Rin", level: 13, jobLevel: 2, online: true, party: { size: 3, max: 5 }, guild: null, relation: "none" },
  });
  assert.equal((await profile({ requestId: "p2", targetId: w.ids.Mali })).profile!.mapId, "town-01", "เพื่อนเห็นพื้นที่");
  assert.equal((await profile({ requestId: "p3", targetId: w.ids.Mali })).profile!.relation, "friend");
  const ivy = (await profile({ requestId: "p4", targetName: "Ivy" })).profile!;
  assert.deepEqual(ivy, { playerId: w.ids.Ivy, name: "Ivy", level: 1, online: false, party: null, guild: null, relation: "none" }, "ออฟไลน์อ่านจากบันทึก");
  assert.equal((await profile({ requestId: "p5", targetId: w.ids.Aster })).profile!.relation, "self");

  w.block.add(`${w.ids.Rin}>${w.ids.Aster}`);
  const hidden = (await profile({ requestId: "p6", targetId: w.ids.Rin })).profile!;
  assert.equal(hidden.online, undefined, "คนที่บล็อกเรา ไม่บอกว่าออนไลน์");
  assert.equal(hidden.party, undefined);
  assert.equal(hidden.name, "Rin");

  assert.equal((await profile({ requestId: "p7", targetName: "Nobody" })).reason, "not-found");
  assert.equal((await profile({ requestId: "p8" })).reason, "bad-request");
  for (let i = 0; i < FRIENDS.profilePerWindow; i++) await profile({ requestId: `burst${i}`, targetId: w.ids.Rin });
  assert.equal((await profile({ requestId: "too", targetId: w.ids.Rin })).reason, "too-fast");
  w.clock.now += FRIENDS.profileWindowMs;
  assert.equal((await profile({ requestId: "later", targetId: w.ids.Rin })).ok, true, "รอแล้วถามได้อีก");
});

test("G11.129 โปรไฟล์: ของที่สวมทั้งคนออนไลน์และออฟไลน์ · ส่งเฉพาะช่อง ชนิด เกรด ออปชั่น ตีบวก · คนที่บล็อกเราไม่ส่ง · อ่านไม่ได้โปรไฟล์ยังเปิดได้", async () => {
  const w = await world();
  const worn: EquippedItem[] = [
    { slot: "head", stackId: "secret-1", itemTypeId: "hat.oak-guard", locked: true },
    { slot: "body", stackId: "secret-2", itemTypeId: "ag-coat", forgeLevel: 5, quality: { version: 1, instanceId: "secret-3", grade: "rare", options: [{ id: "crit", value: 38 }] } },
    { slot: "fashion-head", stackId: "secret-4", itemTypeId: "fashion.traveler-cap" },
  ];
  const asked: string[] = [];
  let broken = false;
  const social = new SocialService({
    ledger: () => w.services.friends,
    now: () => w.clock.now,
    autoPump: false,
    blocks: { isBlocked: (o, t) => w.block.has(`${o}>${t}`) },
    partyOf: () => null,
    inParty: () => false,
    equippedOf: async (id) => {
      asked.push(id);
      if (broken) throw new Error("อ่านไม่ได้ (ทดสอบ)");
      return worn;
    },
  });
  social.addRoom(w.meadow);
  w.meadow.sit(w.ids.Aster!, "Aster");
  w.meadow.sit(w.ids.Rin!, "Rin");
  await social.pump();
  let n = 0;
  const profile = async (who: string) => {
    await social.handleProfile(w.meadow, "s-Aster", { requestId: `g${++n}`, targetId: w.ids[who] });
    return w.meadow.last<ProfileResult>("s-Aster", S2C.profileResult)!.profile!;
  };
  const shown = [
    { slot: "head", itemTypeId: "hat.oak-guard" },
    { slot: "body", itemTypeId: "ag-coat", quality: { grade: "rare", options: [{ id: "crit", value: 38 }] }, forgeLevel: 5 },
  ];
  assert.deepEqual((await profile("Rin")).gear, shown, "ออนไลน์");
  const ivy = await profile("Ivy");
  assert.equal(ivy.online, false);
  assert.deepEqual(ivy.gear, shown, "ออฟไลน์");
  assert.doesNotMatch(JSON.stringify(w.meadow.sent), /secret|locked/);

  w.block.add(`${w.ids.Rin}>${w.ids.Aster}`);
  asked.length = 0;
  assert.equal("gear" in (await profile("Rin")), false, "คนที่บล็อกเรา");
  assert.deepEqual(asked, [], "ไม่อ่านด้วย");

  broken = true;
  const still = await profile("Ivy");
  assert.equal(still.name, "Ivy");
  assert.equal("gear" in still, false);
});

test("G11.56 ขอแล้วยกเลิกวนซ้ำ: อีกฝ่ายได้แจ้งครั้งเดียวใน 5 นาที รายชื่อคำขอยังตรง · คนอื่นขอยังแจ้ง · ครบเวลาแจ้งใหม่", async () => {
  const w = await world();
  w.meadow.sit(w.ids.Aster!, "Aster");
  w.meadow.sit(w.ids.Mali!, "Mali");
  w.town.sit(w.ids.Rin!, "Rin");
  await w.settle();
  let n = 0;
  const ask = (who: string, action: string) => w.social.handleFriend(w.meadow, `s-${who}`, { requestId: `loop${++n}`, action, targetId: w.ids.Rin });
  const incoming = () => w.town.last<FriendsSnapshot>("s-Rin", S2C.friends)!.incoming.map((r) => r.name);
  for (let i = 0; i < 10; i++) {
    await ask("Aster", "request");
    assert.deepEqual(incoming(), ["Aster"]);
    await ask("Aster", "cancel");
    assert.deepEqual(incoming(), []);
  }
  assert.equal(w.town.count("s-Rin", S2C.friendEvent), 1);
  await ask("Mali", "request");
  assert.equal(w.town.count("s-Rin", S2C.friendEvent), 2);
  w.clock.now += REQUEST_NOTE_MS;
  await ask("Aster", "request");
  assert.equal(w.town.count("s-Rin", S2C.friendEvent), 3);
  await w.social.handleFriend(w.town, "s-Rin", { requestId: "yes", action: "accept", targetId: w.ids.Aster });
  assert.equal(w.meadow.count("s-Aster", S2C.friendEvent), 1);
});

test("(G11.61) เพื่อน คำขอ และโปรไฟล์ได้หน้าตาตามอาชีพปัจจุบัน · เปลี่ยนอาชีพแล้วรายชื่อเปลี่ยนตาม · ออกไปแล้วยังรู้อาชีพล่าสุด", async () => {
  const w = await world();
  await w.befriend("Aster", "Rin");
  w.meadow.sit(w.ids.Aster!, "Aster").avatar = avatarText("assassin", "M03:1:0", () => undefined);
  const rin = w.town.sit(w.ids.Rin!, "Rin");
  rin.avatar = avatarText("novice", "F02:6:1", () => undefined);
  w.town.sit(w.ids.Mali!, "Mali").avatar = avatarText("mage", "F05:9:0", () => undefined);
  await w.settle();
  const friend = () => w.social.snapshotOf(w.ids.Aster!)!.friends[0]!;
  assert.equal(friend().avatar, rin.avatar);

  rin.avatar = avatarText("archer", "F02:6:1", () => undefined);
  w.clock.now += 1_000;
  await w.settle();
  assert.equal(friend().avatar, rin.avatar);
  assert.equal(w.meadow.last<FriendsSnapshot>("s-Aster", S2C.friends)!.friends[0]!.avatar, rin.avatar, "ส่งรายชื่อใหม่เองเมื่ออาชีพเปลี่ยน");

  await w.social.handleFriend(w.town, "s-Mali", { requestId: "m", action: "request", targetId: w.ids.Aster });
  await w.settle();
  assert.match(w.meadow.last<FriendsSnapshot>("s-Aster", S2C.friends)!.incoming[0]!.avatar!, /^mage\|/);
  await w.social.handleProfile(w.meadow, "s-Aster", { requestId: "p", targetId: w.ids.Mali });
  assert.match(w.meadow.last<ProfileResult>("s-Aster", S2C.profileResult)!.profile!.avatar!, /^mage\|/);

  w.town.leave(w.ids.Rin!);
  await w.settle();
  w.clock.now += FRIENDS.travelGraceMs + 1;
  await w.settle();
  assert.equal(friend().online, false);
  assert.equal(friend().avatar, rin.avatar);
});
